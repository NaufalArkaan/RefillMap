import test from "node:test";
import assert from "node:assert/strict";
import {
  buildGoogleMapsDirectionsUrl,
  buildOpenStreetMapUrl,
  extractFirstValidationError,
  formatCoordinates,
  resolveMediaUrl,
  stripDemoTag,
} from "./utils.ts";

test("resolveMediaUrl resolves relative, storage, absolute, and empty paths", () => {
  assert.equal(resolveMediaUrl(null), null);
  assert.equal(resolveMediaUrl(""), null);
  assert.equal(
    resolveMediaUrl("https://cdn.example.com/photo.jpg"),
    "https://cdn.example.com/photo.jpg"
  );
  assert.equal(
    resolveMediaUrl("reports/sample.jpg"),
    "http://localhost:8000/storage/reports/sample.jpg"
  );
  assert.equal(
    resolveMediaUrl("storage/refill-points/a.png"),
    "http://localhost:8000/storage/refill-points/a.png"
  );
  assert.equal(
    resolveMediaUrl("/storage/refill-points/b.png"),
    "http://localhost:8000/storage/refill-points/b.png"
  );
});

test("stripDemoTag identifies and cleanly strips demo prefix", () => {
  assert.deepEqual(stripDemoTag("[Data Demo Pengujian] Lokasi contoh"), {
    clean: "Lokasi contoh",
    isDemo: true,
  });
  assert.deepEqual(stripDemoTag("Lokasi publik nyata"), {
    clean: "Lokasi publik nyata",
    isDemo: false,
  });
  assert.deepEqual(stripDemoTag(null), { clean: "", isDemo: false });
});

test("formatCoordinates, map URL builders, and validation helper behave predictably", () => {
  assert.equal(formatCoordinates(-7.9666204, 112.6326321, 5), "-7.96662, 112.63263");
  assert.equal(
    buildGoogleMapsDirectionsUrl(-7.96, 112.63),
    "https://www.google.com/maps/dir/?api=1&destination=-7.96,112.63"
  );
  assert.equal(
    buildOpenStreetMapUrl(-7.96, 112.63),
    "https://www.openstreetmap.org/?mlat=-7.96&mlon=112.63#map=17/-7.96/112.63"
  );
  assert.equal(
    extractFirstValidationError({ email: ["Email sudah digunakan"] }, "email"),
    "Email sudah digunakan"
  );
  assert.equal(extractFirstValidationError(undefined, "email"), undefined);
});
