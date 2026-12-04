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

const Serializer = /*@__PURE__*/ (function () {
  class Serializer {
    #context = new Map();

    // Seed-independent sort keys, shared by every serializer taking part
    // in one top-level run, so a subtree that is sorted more than once
    // (in a key pass and again in the output pass, or at several levels)
    // is only serialized once.
    #sortKeyCache = new Map<any, string>();

    // Objects seeded into this instance by `sortKey`: the in-progress
    // ancestors of the value being sorted.
    #seeded = new Set<any>();

    // Set when a serialization on this instance resolves a reference id
    // (a seeded ancestor, or an in-progress object whose id shifts with
    // the seed size) or sorts with a key that did. The result then
    // depends on the seed and must never be reused from the cache.
    #seedDependent = false;

    compare(a: any, b: any, keyA?: string, keyB?: string): number {
      const typeA = typeof a;
      const typeB = typeof b;

      if (typeA === "string" && typeB === "string") {
        return compareStrings(a, b);
      }

      if (typeA === "number" && typeB === "number") {
        return a - b;
      }

      return compareStrings(
        keyA ?? this.serialize(a, true),
        keyB ?? this.serialize(b, true),
      );
    }

    // Serializes a value on a fresh instance seeded with only the
    // in-progress ancestors of this context (the entries still holding
    // a `#id` placeholder). Used for sort keys: a candidate's own first
    // new object gets the same id in every key, so comparisons are
    // decided by structure, never by visitation order.
    // A key that never resolved a seeded ancestor is independent of the
    // seed, so it is cached and shared with the fresh instances below:
    // without that, an acyclic subtree is reserialized at every level
    // and in both passes, which doubles the work per level.
    sortKey(value: any): string {
      const isObject = value !== null && typeof value === "object";
      if (isObject) {
        const cached = this.#sortKeyCache.get(value);
        if (cached !== undefined) {
          return cached;
        }
      }
      const serializer = new Serializer();
      serializer.#sortKeyCache = this.#sortKeyCache;
      // Remap the seeded ids to a dense range, ordered by the original
      // id (outer to inner), so objects allocated while computing the
      // key start after every seeded id and can never collide with one.
      // Without this, two candidates whose first new object lands on a
      // seeded id get identical sort keys and keep insertion order.
      const ancestors = [...this.#context].filter(([, content]) =>
        /^#\d+$/.test(content),
      );
      ancestors.sort(([, a], [, b]) => Number(a.slice(1)) - Number(b.slice(1)));
      for (const [index, [object]] of ancestors.entries()) {
        serializer.#context.set(object, `#${index}`);
        serializer.#seeded.add(object);
      }
      const key = serializer.serialize(value, true);
      if (serializer.#seedDependent) {
        // A sort inside this key was decided by a seed-dependent key,
        // so this key depends on the seed too.
        this.#seedDependent = true;
      } else if (isObject) {
        this.#sortKeyCache.set(value, key);
      }
      return key;
    }

    // Sorts by precomputed sort keys, one per element, so sorting never
    // serializes inside the comparator and never touches this context.
    // The entries are then written out in sorted order and the final
    // serialization assigns ids in that order.
    sortBy(list: any[], getValue: (item: any) => any = (item) => item) {
      if (list.length < 2) {
        return list;
      }
      const keys = new Map<any, string>();
      for (const item of list) {
        keys.set(item, this.sortKey(getValue(item)));
      }
      return list.sort((a, b) =>
        this.compare(getValue(a), getValue(b), keys.get(a), keys.get(b)),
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
          return this.$object(value);
        }
        case "function": {
          return this.$function(value);
        }
      }

      return String(value);
    }

    serializeObject(object: any): string {
      const objString = Object.prototype.toString.call(object);

      if (objString !== "[object Object]") {
        return this.serializeBuiltInType(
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
        return this.serializeBuiltInType(objName, object);
      }
      if ("toJSON" in object && typeof object.toJSON === "function") {
        const json = object.toJSON();
        return (
          objName +
          (json !== null && typeof json === "object"
            ? this.$object(json)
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

    serializeBuiltInType(type: string, object: any) {
      // @ts-expect-error
      const handler = this["$" + type];
      if (handler) {
        return handler.call(this, object);
      }
      if (typeof object.entries === "function") {
        return this.serializeObjectEntries(type, object.entries());
      }
      throw new Error(`Cannot serialize ${type}`);
    }

    serializeObjectEntries(type: string, entries: Iterable<[any, any]>) {
      const list = Array.from(entries);
      const sortedEntries = this.sortBy(list, (entry) => entry[0]);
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

    $object(object: any) {
      let content = this.#context.get(object);

      if (content === undefined) {
        this.#context.set(object, `#${this.#context.size}`);
        content = this.serializeObject(object);
        this.#context.set(object, content);
      } else if (this.#seeded.has(object) || /^#\d+$/.test(content)) {
        // The result embeds a reference id: a seeded ancestor stays a
        // placeholder for the whole pass, and an in-progress object
        // gets an id that shifts with the seed size.
        this.#seedDependent = true;
      }

      return content;
    }

    $function(fn: any) {
      const fnStr = Function.prototype.toString.call(fn);
      if (
        fnStr.slice(-15 /* "[native code] }".length */) === "[native code] }"
      ) {
        return `${fn.name || ""}()[native]`;
      }
      return `${fn.name}(${fn.length})${fnStr.replace(/\s*\n\s*/g, "")}`;
    }

    $Array(arr: any[]) {
      let content = "[";
      for (let i = 0; i < arr.length; i++) {
        content += this.serialize(arr[i]);
        if (i < arr.length - 1) {
          content += ",";
        }
      }
      return content + "]";
    }

    $Date(date: any) {
      try {
        return `Date(${date.toISOString()})`;
      } catch {
        return `Date(null)`;
      }
    }

    $ArrayBuffer(arr: ArrayBuffer) {
      return `ArrayBuffer[${new Uint8Array(arr).join(",")}]`;
    }

    $Set(set: Set<any>) {
      const list = Array.from(set);
      const sorted = this.sortBy(list);
      return `Set${this.$Array(sorted)}`;
    }

    $Map(map: Map<any, any>) {
      return this.serializeObjectEntries("Map", map.entries());
    }
  }

  for (const type of ["Error", "RegExp", "URL"] as const) {
    // @ts-ignore
    Serializer.prototype["$" + type] = function (val: any) {
      return `${type}(${val})`;
    };
  }

  for (const type of [
    "Int8Array",
    "Uint8Array",
    "Uint8ClampedArray",
    "Int16Array",
    "Uint16Array",
    "Int32Array",
    "Uint32Array",
    "Float32Array",
    "Float64Array",
  ] as const) {
    // @ts-ignore
    Serializer.prototype["$" + type] = function (arr: TypedArray) {
      return `${type}[${arr.join(",")}]`;
    };
  }

  for (const type of ["BigInt64Array", "BigUint64Array"] as const) {
    // @ts-ignore
    Serializer.prototype["$" + type] = function (arr: TypedArray) {
      return `${type}[${arr.join("n,")}${arr.length > 0 ? "n" : ""}]`;
    };
  }
  return Serializer;
})();
