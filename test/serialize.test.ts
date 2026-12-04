import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { isEqual, serialize } from "../src";

describe("serialize", () => {
  describe("primitive and builtins", () => {
    it("string", () => {
      expect(serialize("hello world 😎")).toMatchInlineSnapshot(
        `"'hello world 😎'"`,
      );

      expect(serialize({ msg: "hello world 😎" })).toMatchInlineSnapshot(
        `"{msg:'hello world 😎'}"`,
      );
    });

    it("Date", () => {
      expect(serialize(new Date(0))).toMatchInlineSnapshot(
        `"Date(1970-01-01T00:00:00.000Z)"`,
      );
      expect(serialize(new Date(Number.NaN))).toMatchInlineSnapshot(
        `"Date(null)"`,
      );
    });

    it("boolean", () => {
      expect(serialize(true)).toMatchInlineSnapshot(`"true"`);
      expect(serialize(false)).toMatchInlineSnapshot(`"false"`);
    });

    it("number", () => {
      expect(serialize(0)).toMatchInlineSnapshot(`"0"`);
      expect(serialize(100)).toMatchInlineSnapshot(`"100"`);
      expect(serialize(-100)).toMatchInlineSnapshot(`"-100"`);
      expect(serialize(Number.NaN)).toMatchInlineSnapshot(`"NaN"`);
      expect(serialize(Number.EPSILON)).toMatchInlineSnapshot(
        `"2.220446049250313e-16"`,
      );
      expect(serialize(Number.NEGATIVE_INFINITY)).toMatchInlineSnapshot(
        `"-Infinity"`,
      );
      expect(serialize(Number.POSITIVE_INFINITY)).toMatchInlineSnapshot(
        `"Infinity"`,
      );
    });

    it("null and undefined", () => {
      expect(serialize(null)).toMatchInlineSnapshot(`"null"`);
      expect(serialize(undefined)).toMatchInlineSnapshot(`"undefined"`);
    });

    it("Error", () => {
      expect(serialize(new Error("test"))).toMatchInlineSnapshot(
        `"Error(Error: test)"`,
      );
    });

    it("RegExp", () => {
      expect(serialize(/.*/)).toMatchInlineSnapshot(`"RegExp(/.*/)"`);
    });

    it("URL", () => {
      expect(serialize(new URL("https://example.com"))).toMatchInlineSnapshot(
        `"URL(https://example.com/)"`,
      );
    });

    it("Symbol", () => {
      expect(serialize(Symbol("test"))).toMatchInlineSnapshot(`"Symbol(test)"`);
      expect(serialize(Symbol.for("test"))).toMatchInlineSnapshot(
        `"Symbol(test)"`,
      );
    });

    it("BigInt", () => {
      expect(serialize(9_007_199_254_740_991n)).toMatchInlineSnapshot(
        `"9007199254740991n"`,
      );
    });

    it("Set", () => {
      expect(serialize(new Set([1, 2, 3]))).toMatchInlineSnapshot(
        `"Set[1,2,3]"`,
      );
      expect(serialize(new Set([2, 3, 1]))).toMatchInlineSnapshot(
        `"Set[1,2,3]"`,
      );
      expect(serialize(new Set([{ b: 1 }, { a: 1 }]))).toMatchInlineSnapshot(
        `"Set[{a:1},{b:1}]"`,
      );
    });

    it("Map", () => {
      const map = new Map();
      map.set(1, 4);
      map.set(2, 3);
      map.set("z", 2);
      map.set("a", "1");
      map.set({ x: 42 }, "3");

      expect(serialize(map)).toMatchInlineSnapshot(
        `"Map{{x:42}:'3',1:4,2:3,a:'1',z:2}"`,
      );
    });
  });

  describe("arrays", () => {
    it("Array", () => {
      expect(serialize([1, 2, "x", 3])).toMatchInlineSnapshot(`"[1,2,'x',3]"`);
      expect(serialize([2, 3, "x", 1])).toMatchInlineSnapshot(`"[2,3,'x',1]"`);
    });

    it("Int8Array", () => {
      expect(serialize(new Int8Array([1, 2, 3]))).toMatchInlineSnapshot(
        `"Int8Array[1,2,3]"`,
      );
    });

    it("Uint8Array", () => {
      expect(serialize(new Uint8Array([1, 2, 3]))).toMatchInlineSnapshot(
        `"Uint8Array[1,2,3]"`,
      );
    });

    it("Uint8ClampedArray", () => {
      expect(serialize(new Uint8ClampedArray([1, 2, 3]))).toMatchInlineSnapshot(
        `"Uint8ClampedArray[1,2,3]"`,
      );
    });

    it("Int16Array", () => {
      expect(serialize(new Int16Array([1, 2, 3]))).toMatchInlineSnapshot(
        `"Int16Array[1,2,3]"`,
      );
    });

    it("Uint16Array", () => {
      expect(serialize(new Uint16Array([1, 2, 3]))).toMatchInlineSnapshot(
        `"Uint16Array[1,2,3]"`,
      );
    });

    it("Int32Array", () => {
      expect(serialize(new Int32Array([1, 2, 3]))).toMatchInlineSnapshot(
        `"Int32Array[1,2,3]"`,
      );
    });

    it("Uint32Array", () => {
      expect(serialize(new Uint32Array([1, 2, 3]))).toMatchInlineSnapshot(
        `"Uint32Array[1,2,3]"`,
      );
    });

    it("Float32Array", () => {
      expect(serialize(new Float32Array([1, 2, 3]))).toMatchInlineSnapshot(
        `"Float32Array[1,2,3]"`,
      );
    });

    it("Float64Array", () => {
      expect(serialize(new Float64Array([1, 2, 3]))).toMatchInlineSnapshot(
        `"Float64Array[1,2,3]"`,
      );
    });

    it("BigInt64Array", () => {
      expect(serialize(new BigInt64Array([1n, 2n, 3n]))).toMatchInlineSnapshot(
        `"BigInt64Array[1n,2n,3n]"`,
      );
    });

    it("BigUint64Array", () => {
      expect(serialize(new BigUint64Array([1n, 2n, 3n]))).toMatchInlineSnapshot(
        `"BigUint64Array[1n,2n,3n]"`,
      );
    });

    it("empty BigInt64Array", () => {
      expect(serialize(new BigInt64Array([]))).toMatchInlineSnapshot(
        `"BigInt64Array[]"`,
      );
    });

    it("empty BigUint64Array", () => {
      expect(serialize(new BigUint64Array([]))).toMatchInlineSnapshot(
        `"BigUint64Array[]"`,
      );
    });

    it("ArrayBufferLike", () => {
      expect(serialize(new Uint8Array([1, 2, 3]).buffer)).toMatchInlineSnapshot(
        `"ArrayBuffer[1,2,3]"`,
      );
    });

    it.runIf(typeof Buffer !== "undefined")("Buffer", () => {
      expect(serialize(Buffer.from("hello"))).toMatchInlineSnapshot(
        `"Uint8Array[104,101,108,108,111]"`,
      );
    });
  });

  describe("object", () => {
    it("object", () => {
      expect(serialize({ a: 1, b: 2 })).toMatchInlineSnapshot(`"{a:1,b:2}"`);
      expect(serialize({ b: 2, a: 1 })).toMatchInlineSnapshot(`"{a:1,b:2}"`);
      expect(serialize(Object.create(null))).toMatchInlineSnapshot(`"{}"`);
    });

    it("symbol key", () => {
      expect(serialize({ [Symbol("s")]: 123 })).toMatchInlineSnapshot(`"{}"`);
    });

    it("class", () => {
      class Test {
        x = 1;
      }
      expect(serialize(new Test())).toMatchInlineSnapshot(`"Test{x:1}"`);

      // "CustomEvent" key exists in `globalThis`
      // See: https://github.com/unjs/ohash/issues/137
      class CustomEvent {
        y = 1;
      }
      expect(serialize(new CustomEvent())).toMatchInlineSnapshot(
        `"CustomEvent{y:1}"`,
      );
    });

    it("with toJSON()", () => {
      class TestArray {
        toJSON() {
          return [1, 2, 3];
        }
      }
      expect(serialize(new TestArray())).toMatchInlineSnapshot(
        `"TestArray[1,2,3]"`,
      );
      expect(serialize({ x: new TestArray() })).toMatchInlineSnapshot(
        `"{x:TestArray[1,2,3]}"`,
      );

      class TestObject {
        toJSON() {
          return { a: 1, b: 2 };
        }
      }
      expect(serialize(new TestObject())).toMatchInlineSnapshot(
        `"TestObject{a:1,b:2}"`,
      );

      class TestNull {
        toJSON() {
          return null;
        }
      }
      expect(serialize(new TestNull())).toMatchInlineSnapshot(
        `"TestNull(null)"`,
      );

      class TestString {
        toJSON() {
          return "value";
        }
      }
      expect(serialize(new TestString())).toMatchInlineSnapshot(
        `"TestString('value')"`,
      );
    });

    it("with entries()", () => {
      const form = new FormData();
      form.set("foo", "bar");
      form.set("bar", "baz");
      expect(serialize(form)).toMatchInlineSnapshot(
        `"FormData{bar:'baz',foo:'bar'}"`,
      );

      const params = new URLSearchParams();
      params.set("foo", "bar");
      params.set("bar", "baz");
      expect(serialize(params)).toMatchInlineSnapshot(
        `"URLSearchParams{bar:'baz',foo:'bar'}"`,
      );
    });
  });

  describe("function", () => {
    it("native", () => {
      expect(serialize(Array)).toMatchInlineSnapshot(`"Array()[native]"`);
    });

    it("function", () => {
      function sum(a: number, b: number) {
        return a + b;
      }
      expect(serialize(sum)).toMatchInlineSnapshot(
        `"sum(2)function sum(a, b) {return a + b;}"`,
      );
    });

    it("arrow function", () => {
      const sum = (a: number, b: number) => a + b;
      expect(serialize(sum)).toMatchInlineSnapshot(`"sum(2)(a, b) => a + b"`);
    });
  });

  describe("not supported", () => {
    it("Blob", () => {
      expect(() =>
        serialize(new Blob(["x"])),
      ).toThrowErrorMatchingInlineSnapshot(`[Error: Cannot serialize Blob]`);
    });

    it("WeakMap", () => {
      expect(() => serialize(new WeakMap())).toThrowErrorMatchingInlineSnapshot(
        `[Error: Cannot serialize WeakMap]`,
      );
    });

    it("WeakSet", () => {
      expect(() => serialize(new WeakSet())).toThrowErrorMatchingInlineSnapshot(
        `[Error: Cannot serialize WeakSet]`,
      );
    });

    it.runIf(typeof WeakRef !== "undefined")("WeakRef", () => {
      expect(() =>
        serialize(new WeakRef({})),
      ).toThrowErrorMatchingInlineSnapshot(`[Error: Cannot serialize WeakRef]`);
    });

    const generator = function* () {
      yield 1;
    };

    it("Generator", () => {
      expect(() => serialize(generator())).toThrowErrorMatchingInlineSnapshot(
        `[Error: Cannot serialize Generator]`,
      );
    });

    const asyncGenerator = async function* () {
      yield 1;
    };

    it("AsyncGenerator", () => {
      expect(() =>
        serialize(asyncGenerator()),
      ).toThrowErrorMatchingInlineSnapshot(
        `[Error: Cannot serialize AsyncGenerator]`,
      );
    });

    it("Promise", () => {
      expect(() =>
        serialize(new Promise(() => {})),
      ).toThrowErrorMatchingInlineSnapshot(`[Error: Cannot serialize Promise]`);
    });
  });

  describe("unknown object type", () => {
    let originalToString: any;

    beforeEach(() => {
      originalToString = Object.prototype.toString;
      Object.prototype.toString = function () {
        return "TEST";
      };
    });

    afterEach(() => {
      Object.prototype.toString = originalToString;
    });

    it("throws error", () => {
      expect(() => serialize({})).toThrowErrorMatchingInlineSnapshot(
        `[Error: Cannot serialize unknown:TEST]`,
      );
    });
  });

  describe("circular references", () => {
    it("handles simple circular reference", () => {
      const obj: any = {};
      obj.foo = obj;
      expect(serialize(obj)).toMatchInlineSnapshot(`"{foo:#0}"`);
    });

    it("handles circular references in nested objects", () => {
      const obj: any = { a: { b: {} } };
      obj.a.b = obj;
      expect(serialize(obj)).toMatchInlineSnapshot(`"{a:{b:#0}}"`);
    });

    it("handles circular references in arrays", () => {
      const arr: any[] = [];
      arr.push(arr);
      expect(serialize(arr)).toMatchInlineSnapshot(`"[#0]"`);
    });

    it("handles deep circular references", () => {
      const obj: any = { a: { b: { c: {} } } };
      obj.a.b.c = obj.a;
      expect(serialize(obj)).toMatchInlineSnapshot(`"{a:{b:{c:#1}}}"`);
    });

    it("handles mixed object and array references", () => {
      const obj: any = { a: [] };
      obj.a.push(obj);
      expect(serialize(obj)).toMatchInlineSnapshot(`"{a:[#0]}"`);
    });

    it("handles self-referencing objects with multiple keys", () => {
      const obj: any = { a: {}, b: {} };
      obj.a.ref = obj;
      obj.b.ref = obj;
      expect(serialize(obj)).toMatchInlineSnapshot(`"{a:{ref:#0},b:{ref:#0}}"`);
    });

    it("handles circular references with symbols as keys", () => {
      const sym = Symbol("key");
      const obj: any = {};
      obj[sym] = obj;
      expect(serialize(obj)).toMatchInlineSnapshot(`"{}"`);
    });

    it("handles circular references within Map objects", () => {
      const map = new Map();
      map.set("key", map);
      expect(serialize(map)).toMatchInlineSnapshot(`"Map{key:#0}"`);
    });

    it("handles circular references within keys of Map objects", () => {
      const map = new Map();
      map.set(map, "value");
      expect(serialize(map)).toMatchInlineSnapshot(`"Map{#0:'value'}"`);
    });

    // https://github.com/unjs/ohash/issues/210
    it("serializes circular Map keys the same regardless of insertion order", () => {
      const a: any = { id: "a" };
      const b: any = { id: "b" };
      a.self = a;
      b.self = b;
      const x = new Map([
        [a, 0],
        [b, 0],
      ]);
      const y = new Map([
        [b, 0],
        [a, 0],
      ]);
      expect(serialize(x)).toBe(serialize(y));
      expect(serialize(x)).toMatchInlineSnapshot(
        `"Map{{id:'a',self:#1}:0,{id:'b',self:#2}:0}"`,
      );
    });

    // https://github.com/unjs/ohash/issues/210
    it("serializes circular Set elements the same regardless of insertion order", () => {
      const a: any = { id: "a" };
      const b: any = { id: "b" };
      a.self = a;
      b.self = b;
      const x = new Set([a, b]);
      const y = new Set([b, a]);
      expect(serialize(x)).toBe(serialize(y));
      expect(serialize(x)).toMatchInlineSnapshot(
        `"Set[{id:'a',self:#1},{id:'b',self:#2}]"`,
      );
    });

    // https://github.com/unjs/ohash/issues/210
    it("serializes circular keys decided after the self reference the same regardless of insertion order", () => {
      const a: any = { z: "a" };
      const b: any = { z: "b" };
      a.self = a;
      b.self = b;
      const x = new Map([
        [a, 1],
        [b, 2],
      ]);
      const y = new Map([
        [b, 2],
        [a, 1],
      ]);
      expect(serialize(x)).toBe(serialize(y));
      expect(serialize(x)).toMatchInlineSnapshot(
        `"Map{{self:#1,z:'a'}:1,{self:#2,z:'b'}:2}"`,
      );
      const setX = new Set([a, b]);
      const setY = new Set([b, a]);
      expect(serialize(setX)).toBe(serialize(setY));
      expect(serialize(setX)).toMatchInlineSnapshot(
        `"Set[{self:#1,z:'a'},{self:#2,z:'b'}]"`,
      );
    });

    // Seeded sort keys used to collide when the outer array and the Map
    // both held #ids, so the self-referencing key and the Map-referencing
    // key got identical sort keys and kept insertion order.
    it("serializes seeded circular Map keys the same regardless of insertion order", () => {
      const a: any = {};
      a.ref = a;
      const x = new Map<any, any>();
      const b1 = { ref: x };
      x.set(a, 0);
      x.set(b1, 0);
      const y = new Map<any, any>();
      const b2 = { ref: y };
      y.set(b2, 0);
      y.set(a, 0);
      expect(serialize([a, x])).toBe(serialize([a, y]));
      expect(serialize([a, x])).toMatchInlineSnapshot(
        `"[{ref:#1},Map{{ref:#2}:0,{ref:#1}:0}]"`,
      );
      expect(isEqual([a, x], [a, y])).toBe(true);
    });

    it("serializes seeded circular Set elements the same regardless of insertion order", () => {
      const a: any = {};
      a.ref = a;
      const x = new Set<any>();
      const b1 = { ref: x };
      x.add(a);
      x.add(b1);
      const y = new Set<any>();
      const b2 = { ref: y };
      y.add(b2);
      y.add(a);
      expect(serialize([a, x])).toBe(serialize([a, y]));
      expect(serialize([a, x])).toMatchInlineSnapshot(
        `"[{ref:#1},Set[{ref:#2},{ref:#1}]]"`,
      );
      expect(isEqual([a, x], [a, y])).toBe(true);
    });

    it("serializes a Set nested 25 levels deep", () => {
      const build = (depth: number): Set<any> => {
        let set = new Set<any>([0]);
        for (let i = 0; i < depth; i++) {
          set = new Set<any>([set]);
        }
        return set;
      };
      expect(serialize(build(25))).toBe(serialize(build(25)));
    });

    it("serializes a Set with two elements per level nested 25 levels deep", () => {
      // Each level holds the child Set plus a number, so sorting has to
      // key the child at every level. Without shared sort keys this
      // reserializes the subtree per level and takes minutes; finishing
      // at all is the assertion.
      const build = (depth: number): Set<any> => {
        let set = new Set<any>([depth]);
        for (let i = depth - 1; i > 0; i--) {
          set = new Set<any>([set, i]);
        }
        return set;
      };
      expect(serialize(build(25))).toBe(serialize(build(25)));
    });

    it("serializes many empty Sets without copying the context for each one", () => {
      const arr = Array.from({ length: 20_000 }, () => new Set());
      expect(serialize(arr)).toBe(`[${"Set[],".repeat(19_999)}Set[]]`);
    });

    it("handles circular references within Set objects", () => {
      const set = new Set();
      set.add(set);
      expect(serialize(set)).toMatchInlineSnapshot(`"Set[#0]"`);

      const obj = {
        a: {},
        b: new Set(),
      };

      obj.a = obj.b;
      obj.b.add(1);
      obj.b.add(obj.a);

      expect(serialize(obj)).toMatchInlineSnapshot(
        `"{a:Set[#1,1],b:Set[#1,1]}"`,
      );
    });

    it("handles multiple circular references within the same object", () => {
      const obj: any = { a: { name: "A" }, b: { name: "B" } };
      obj.a.ref = obj.b;
      obj.b.ref = obj.a;
      expect(serialize(obj)).toMatchInlineSnapshot(
        `"{a:{name:'A',ref:{name:'B',ref:#1}},b:{name:'B',ref:#1}}"`,
      );
    });

    it("handles deep recursion with multiple levels of references", () => {
      const obj: any = { x: { y: { z: {} } } };
      obj.x.y.z.ref1 = obj.x;
      obj.x.y.z.ref2 = obj;
      expect(serialize(obj)).toMatchInlineSnapshot(
        `"{x:{y:{z:{ref1:#1,ref2:#0}}}}"`,
      );
    });
  });

  describe("output", () => {
    it("provides stable output", () => {
      const simple = {
        a: { _: 1, b: { _: 2, c: { _: 3 } } },
        b: { _: 1, b: { _: 2, c: { _: 3 } } },
      };

      expect(serialize(simple)).toMatchInlineSnapshot(
        `"{a:{_:1,b:{_:2,c:{_:3}}},b:{_:1,b:{_:2,c:{_:3}}}}"`,
      );

      const a = { _: 1, b: { _: 2, c: { _: 3 } } };
      const refs = { a: a, b: a };

      expect(serialize(refs)).toMatchInlineSnapshot(`"${serialize(simple)}"`);
    });
  });
});

// https://github.com/unjs/ohash/issues/177
describe("locale independence", () => {
  const nativeLocaleCompare = String.prototype.localeCompare;

  afterEach(() => {
    String.prototype.localeCompare = nativeLocaleCompare;
  });

  // In Slovak, the digraph `ch` is a distinct letter sorted after `h`
  const useSlovakLocale = () => {
    String.prototype.localeCompare = function (this: string, that: string) {
      return nativeLocaleCompare.call(this, that, "sk");
    };
  };

  it("sorts object keys independently of the locale", () => {
    useSlovakLocale();
    expect(serialize({ destination: "bar", checkIn: "foo" })).toBe(
      "{checkIn:'foo',destination:'bar'}",
    );
  });

  it("sorts Set entries independently of the locale", () => {
    useSlovakLocale();
    expect(serialize(new Set(["destination", "checkIn"]))).toBe(
      "Set['checkIn','destination']",
    );
  });

  it("sorts Map keys independently of the locale", () => {
    useSlovakLocale();
    const map = new Map<any, any>([
      ["destination", "bar"],
      ["checkIn", "foo"],
      [{ destination: 1 }, 1],
      [{ checkIn: 1 }, 2],
    ]);
    expect(serialize(map)).toBe(
      "Map{{checkIn:1}:2,{destination:1}:1,checkIn:'foo',destination:'bar'}",
    );
  });

  it("never uses locale-sensitive comparison", () => {
    String.prototype.localeCompare = () => {
      throw new Error("localeCompare is locale-dependent and must not be used");
    };
    expect(serialize({ destination: "bar", checkIn: "foo" })).toBe(
      "{checkIn:'foo',destination:'bar'}",
    );
    expect(serialize(new Set(["destination", "checkIn", 1, { a: 1 }]))).toBe(
      "Set[{a:1},1,'checkIn','destination']",
    );
    expect(serialize(new Map([["destination", 1] as const]))).toBe(
      "Map{destination:1}",
    );
  });

  // Sorting stays backward compatible for printable ASCII,
  // so hashes of existing payloads do not change.
  const expectCollationOrder = (keys: string[]) => {
    const object = Object.fromEntries(keys.map((key) => [key, 0]));
    const sorted = [...keys].sort((a, b) => a.localeCompare(b, "en"));
    expect(serialize(object)).toBe(
      `{${sorted.map((key) => `${key}:0`).join(",")}}`,
    );
  };

  it("keeps the key order previously produced by localeCompare", () => {
    expectCollationOrder([
      "userId",
      "createdAt",
      "ID",
      "_id",
      "$ref",
      "x-foo",
      "user_name",
      "v1",
      "v10",
      "2020",
      "fooBar",
      "foobar",
      "FOOBAR",
      "a",
      "A",
      "z",
      "Z",
      "with space",
      "a.b",
      "a/b",
      String.raw`a\b`,
      "a|b",
      "a~b",
      "a+b",
    ]);
  });

  it("orders every printable ASCII character as localeCompare does", () => {
    expectCollationOrder(
      Array.from({ length: 95 }, (_, i) => String.fromCodePoint(32 + i)),
    );
  });
});

// https://github.com/cloudflare/workerd/issues/3641
describe("Object.prototype.toString issues", () => {
  let originalToString: any;

  beforeEach(() => {
    originalToString = Object.prototype.toString;
    Object.prototype.toString = function () {
      return "[object Object]";
    };
  });

  afterEach(() => {
    Object.prototype.toString = originalToString;
  });

  it("URL", () => {
    expect(serialize(new URL("https://example.com"))).toMatchInlineSnapshot(
      `"URL(https://example.com/)"`,
    );
  });

  it("Blob", () => {
    expect(() => serialize(new Blob(["x"]))).toThrowErrorMatchingInlineSnapshot(
      `[Error: Cannot serialize Blob]`,
    );
  });

  it("FormData", () => {
    const form = new FormData();
    form.set("foo", "bar");
    form.set("bar", "baz");
    expect(serialize(form)).toMatchInlineSnapshot(
      `"FormData{bar:'baz',foo:'bar'}"`,
    );
  });

  it("URLSearchParams", () => {
    const form = new URLSearchParams();
    form.set("foo", "bar");
    form.set("bar", "baz");
    expect(serialize(form)).toMatchInlineSnapshot(
      `"URLSearchParams{bar:'baz',foo:'bar'}"`,
    );
  });
});
