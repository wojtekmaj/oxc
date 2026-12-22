import assert from "node:assert/strict";
import { realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { isAbsolute } from "node:path";
import type { TransformOptions } from "../../napi/transform/index.js";

const [library] = process.argv.slice(2);
assert.ok(library && isAbsolute(library) && process.env.LLVM_PROFILE_FILE);

process.env.NAPI_RS_NATIVE_LIBRARY_PATH = library;
delete process.env.NAPI_RS_FORCE_WASI;
delete process.env.NAPI_RS_WASI_FLAVOR;

const { transformSync } = await import("../../napi/transform/index.js");
assert.ok(createRequire(import.meta.url).cache[realpathSync(library)]);

function generate(count: number, make: (index: number) => string): string {
  return Array.from({ length: count }, (_, i) => make(i)).join("\n");
}

function train(filename: string, source: string, options: TransformOptions): void {
  const result = transformSync(filename, source, { ...options, sourcemap: true });
  assert.deepEqual(result.errors, []);
  assert.ok(result.code && result.map);
}

const views =
  `import { useMemo } from "react";
    type Station = { code: string; readings: number[]; unit?: string };
  `
  + generate(
    96,
    (i) => `
    export function Gauge${i}({ station }: { station: Station }) {
      const peak = useMemo(() => Math.max(...station.readings), [station]);
      return <meter title={station.code} max={${i + 1}} value={peak}>
        {peak} {station.unit ?? "°C"} 🌡️
      </meter>;
    }`,
  );

const handlers =
  `import { Service, Listen, Bus } from "./bus";\n`
  + generate(
    80,
    (i) => `
      @Service("topic${i}")
      export class Listener${i} {
        constructor(private readonly bus: Bus) {}
        @Listen("tick")
        handle(value: number, labels: string[]): void { this.bus.publish(value + ${i}, labels); }
      }`,
  );

const buffers = generate(
  96,
  (i) => `
      export class BatchWriter${i} extends Channel {
        #pending = [];
        #limit = ${i + 1};
        constructor(config) {
          if (config?.fast) super(config); else super({});
          this.#limit = config?.capacity ?? this.#limit;
        }
        async push(item) {
          this.#pending.push(item);
          if (this.#pending.length >= this.#limit) await this.send(this.#pending.splice(0));
        }
      }`,
);

train("listeners.ts", handlers, { decorator: { legacy: true, emitDecoratorMetadata: true } });
train("batches.js", buffers, { target: "es2015" });
train("gauges.tsx", views, { jsx: { development: true, refresh: true } });
