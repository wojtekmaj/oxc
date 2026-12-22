class Base {}

class Derived extends Base {
  value = 123;

  constructor(parent = super()) {
    if (parent === null) super();
  }
}

expect(new Derived().value).toBe(123);
expect(new Derived(null).value).toBe(123);
