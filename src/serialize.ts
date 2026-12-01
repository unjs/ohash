// Originally based on https://github.com/puleos/object-hash v3.0.0 (MIT)

type TypedArray =
  | Int8Array
  | Uint8Array
  | Uint8ClampedArray
  | Int16Array
  | Uint16Array
  | Int32Array
  | Uint32Array
  | Float32Array
  | Float64Array
  | BigInt64Array
  | BigUint64Array;

/**
 * Serializes any input value into a string for hashing.
 *
 * This method uses best efforts to generate stable serialized values.
 * However, it is not designed for security purposes.
 * Keep in mind that there is always a chance of intentional collisions caused by user input.
 *
 * @param input any value to serialize
 * @return {string} serialized string value
 */
export function serialize(input: any): string {
  if (typeof input === "string") {
    return `'${input}'`;
  }
  return new Serializer().serialize(input);
}

// Sort weights of printable ASCII, matching the order previously produced by
// `localeCompare` (identical in every ICU locale, verified in tests below).
// Uppercase letters share the weight of their lowercase counterpart and are
// only used as a tie-breaker, as collation does.
const asciiOrder =
  " _-,;:!?.'\"()[]{}@*/\\&#%`^+<=>|~$0123456789abcdefghijklmnopqrstuvwxyz";
const asciiWeights = /*@__PURE__*/ (function () {
  const weights = new Uint8Array(128);
  for (let i = 0; i < asciiOrder.length; i++) {
    weights[asciiOrder.charCodeAt(i)] = i + 1;
  }
  for (let code = 65 /* A */; code <= 90 /* Z */; code++) {
    weights[code] = weights[code + 32];
  }
  return weights;
})();

/**
 * Compares two strings in a stable, environment independent way.
 *
 * `localeCompare` is not used as its result depends on the environment locale
 * (in Slovak, for example, `ch` is a single letter sorted after `h`) and on the
 * ICU data the runtime was built with.
 *
 * Printable ASCII keeps the collation order to avoid needlessly changing hashes,
 * anything else is compared by UTF-16 code units.
 */
function compareStrings(a: string, b: string): number {
  if (a === b) {
    return 0;
  }
  const length = Math.min(a.length, b.length);
  let tieBreaker = 0;
  for (let i = 0; i < length; i++) {
    const codeA = a.charCodeAt(i);
    const codeB = b.charCodeAt(i);
    if (codeA === codeB) {
      continue;
    }
    // Non-ASCII (and control characters) sort after ASCII, by code unit
    const weightA =
      codeA < 128 && asciiWeights[codeA] ? asciiWeights[codeA] : codeA + 128;
    const weightB =
      codeB < 128 && asciiWeights[codeB] ? asciiWeights[codeB] : codeB + 128;
    if (weightA !== weightB) {
      return weightA < weightB ? -1 : 1;
    }
    if (tieBreaker === 0) {
      tieBreaker = codeA > codeB ? -1 : 1; // lowercase before uppercase
    }
  }
  if (a.length !== b.length) {
    return a.length < b.length ? -1 : 1;
  }
  return tieBreaker;
}

class Serializer {
  #context: Map<any, string>;
  #pure: Map<any, string>;
  #hits = 0;

  constructor(context?: Map<any, string>, pure = new Map<any, string>()) {
    this.#context = new Map(context);
    this.#pure = pure;
  }

  #compare(a: any, b: any): number {
    const typeA = typeof a;
    const typeB = typeof b;

    if (typeA === "string" && typeB === "string") {
      return compareStrings(a, b);
    }

    if (typeA === "number" && typeB === "number") {
      return a - b;
    }

    return compareStrings(
      new Serializer(this.#context, this.#pure).serialize(a, true),
      new Serializer(this.#context, this.#pure).serialize(b, true),
    );
  }

  serialize(value: any, noQuotes?: boolean): string {
    if (value === null) {
      return "null";
    }

    switch (typeof value) {
      case "string": {
        return noQuotes ? value : `'${value}'`;
      }
      case "bigint": {
        return `${value}n`;
      }
      case "object": {
        return this.#object(value);
      }
      case "function": {
        const fnStr = Function.prototype.toString.call(value);
        return fnStr.slice(-15 /* "[native code] }".length */) ===
          "[native code] }"
          ? `${value.name || ""}()[native]`
          : `${value.name}(${value.length})${fnStr.replace(/\s*\n\s*/g, "")}`;
      }
    }

    return String(value);
  }

  #object(object: any): string {
    let content = this.#context.get(object);
    if (content !== undefined) {
      this.#hits++;
      return content;
    }
    content = this.#pure.get(object);
    if (content === undefined) {
      const hits = this.#hits;
      this.#context.set(object, `#${this.#context.size}`);
      content = this.#serializeObject(object);
      this.#context.set(object, content);
      if (this.#hits === hits) {
        this.#pure.set(object, content);
      }
    }
    return content;
  }

  #serializeObject(object: any): string {
    const objString = Object.prototype.toString.call(object);

    if (objString !== "[object Object]") {
      return this.#serializeBuiltInType(
        objString.length < 10 /* '[object a]'.length === 10, the minimum */
          ? `unknown:${objString}`
          : objString.slice(8, -1) /* '[object '.length === 8 */,
        object,
      );
    }

    const constructor = object.constructor;
    const objName =
      constructor === Object || constructor === undefined
        ? ""
        : constructor.name;

    // @ts-expect-error
    if (objName !== "" && globalThis[objName] === constructor) {
      return this.#serializeBuiltInType(objName, object);
    }
    if ("toJSON" in object && typeof object.toJSON === "function") {
      const json = object.toJSON();
      return (
        objName +
        (json !== null && typeof json === "object"
          ? this.#object(json)
          : `(${this.serialize(json)})`)
      );
    }

    const keys = Object.keys(object).sort(compareStrings);
    let content = `${objName}{`;
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      content += `${key}:${this.serialize(object[key])}`;
      if (i < keys.length - 1) {
        content += ",";
      }
    }
    return content + "}";
  }

  #array(arr: any[]): string {
    let content = "[";
    for (let i = 0; i < arr.length; i++) {
      content += this.serialize(arr[i]);
      if (i < arr.length - 1) {
        content += ",";
      }
    }
    return content + "]";
  }

  #serializeObjectEntries(type: string, entries: Iterable<[any, any]>): string {
    const sortedEntries = Array.from(entries).sort(
      (a, b) =>
        this.#compare(a[0], b[0]) ||
        (type === "Map" ? this.#compare(a[1], b[1]) : 0),
    );
    let content = `${type}{`;
    for (let i = 0; i < sortedEntries.length; i++) {
      const [key, value] = sortedEntries[i];
      content += `${this.serialize(key, true)}:${this.serialize(value)}`;
      if (i < sortedEntries.length - 1) {
        content += ",";
      }
    }
    return content + "}";
  }

  #serializeBuiltInType(type: string, object: any): string {
    switch (type) {
      case "Array": {
        return this.#array(object);
      }
      case "Set": {
        return `Set${this.#array(Array.from(object).sort((a, b) => this.#compare(a, b)))}`;
      }
      case "Map": {
        return this.#serializeObjectEntries("Map", object.entries());
      }
      case "Date": {
        try {
          return `Date(${object.toISOString()})`;
        } catch {
          return "Date(null)";
        }
      }
      case "ArrayBuffer": {
        return `ArrayBuffer[${new Uint8Array(object).join(",")}]`;
      }
      case "Error":
      case "RegExp":
      case "URL": {
        return `${type}(${object})`;
      }
      case "Int8Array":
      case "Uint8Array":
      case "Uint8ClampedArray":
      case "Int16Array":
      case "Uint16Array":
      case "Int32Array":
      case "Uint32Array":
      case "Float32Array":
      case "Float64Array": {
        return `${type}[${(object as TypedArray).join(",")}]`;
      }
      case "BigInt64Array":
      case "BigUint64Array": {
        return `${type}[${(object as TypedArray).join("n,")}${object.length > 0 ? "n" : ""}]`;
      }
    }
    if (typeof object.entries === "function") {
      return this.#serializeObjectEntries(type, object.entries());
    }
    throw new Error(`Cannot serialize ${type}`);
  }
}
