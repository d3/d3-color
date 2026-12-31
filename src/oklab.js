import define, {extend} from "./define.js";
import {Color, rgbConvert, Rgb} from "./color.js";
import {degrees, radians} from "./math.js";

const K = 0.18; // Same relative lightness step as Lab, on a 0–1 scale.
const epsilon = 0.000004; // Powerless hue in CSS Color 4.

// Extended sRGB transfer functions preserve negative, out-of-gamut channels.
function linear(x) {
  x /= 255;
  return Math.abs(x) <= 0.04045 ? x / 12.92 : Math.sign(x) * Math.pow((Math.abs(x) + 0.055) / 1.055, 2.4);
}

function gamma(x) {
  return 255 * (Math.abs(x) <= 0.0031308 ? x * 12.92 : Math.sign(x) * (1.055 * Math.pow(Math.abs(x), 1 / 2.4) - 0.055));
}

// https://www.w3.org/TR/css-color-4/#color-conversion-code
// Compose the linear sRGB ↔ XYZ D65 ↔ LMS matrices to avoid an intermediate conversion.
function oklabConvert(o) {
  if (o instanceof Oklab) return new Oklab(o.l, o.a, o.b, o.opacity);
  if (o instanceof Oklch) return oklch2lab(o);
  if (!(o instanceof Rgb)) o = rgbConvert(o);
  const r = linear(o.r), g = linear(o.g), b = linear(o.b);
  if (r === g && g === b) return new Oklab(Math.cbrt(r), 0, 0, o.opacity);
  const l = Math.cbrt(0.4122214694707631 * r + 0.5363325372617348 * g + 0.0514459932675022 * b),
        m = Math.cbrt(0.2119034958178252 * r + 0.6806995506452344 * g + 0.1073969535369406 * b),
        s = Math.cbrt(0.0883024591900564 * r + 0.2817188391361215 * g + 0.6299787016738222 * b);
  return new Oklab(
    0.2104542683093140 * l + 0.7936177747023054 * m - 0.0040720430116193 * s,
    1.9779985324311684 * l - 2.4285922420485799 * m + 0.4505937096174110 * s,
    0.0259040424655478 * l + 0.7827717124575296 * m - 0.8086757549230774 * s,
    o.opacity
  );
}

export default function oklab(l, a, b, opacity) {
  return arguments.length === 1 ? oklabConvert(l) : new Oklab(l, a, b, opacity == null ? 1 : opacity);
}

function Oklab(l, a, b, opacity) {
  this.l = +l;
  this.a = +a;
  this.b = +b;
  this.opacity = +opacity;
}

define(Oklab, oklab, extend(Color, {
  brighter(k) {
    return new Oklab(this.l + K * (k == null ? 1 : k), this.a, this.b, this.opacity);
  },
  darker(k) {
    return new Oklab(this.l - K * (k == null ? 1 : k), this.a, this.b, this.opacity);
  },
  rgb() {
    const a = isNaN(this.a) ? 0 : this.a, b = isNaN(this.b) ? 0 : this.b;
    // Unequal channels from matrix roundoff would give grays a spurious HSL hue.
    if (a === 0 && b === 0) {
      const gray = this.l === 1 ? 255 : gamma(this.l ** 3);
      return new Rgb(gray, gray, gray, this.opacity);
    }
    const l = (this.l + 0.3963377773761749 * a + 0.2158037573099136 * b) ** 3,
          m = (this.l - 0.1055613458156586 * a - 0.0638541728258133 * b) ** 3,
          s = (this.l - 0.0894841775298119 * a - 1.2914855480194092 * b) ** 3;
    return new Rgb(
      gamma(4.0767416360759580 * l - 3.3077115392580616 * m + 0.2309699031821044 * s),
      gamma(-1.2684379732850320 * l + 2.6097573492876880 * m - 0.3413193760026573 * s),
      gamma(-0.0041960761386756 * l - 0.7034186179359363 * m + 1.7076146940746117 * s),
      this.opacity
    );
  }
}));

function oklchConvert(o) {
  if (o instanceof Oklch) return new Oklch(o.l, o.c, o.h, o.opacity);
  if (!(o instanceof Oklab)) o = oklabConvert(o);
  const c = Math.hypot(o.a, o.b);
  const h = c <= epsilon ? NaN : Math.atan2(o.b, o.a) * degrees;
  return new Oklch(o.l, c, h < 0 ? (h + 360) % 360 : h, o.opacity);
}

export function oklch(l, c, h, opacity) {
  return arguments.length === 1 ? oklchConvert(l) : new Oklch(l, c, h, opacity == null ? 1 : opacity);
}

function Oklch(l, c, h, opacity) {
  this.l = +l;
  this.c = +c;
  this.h = +h;
  this.opacity = +opacity;
}

function oklch2lab(o) {
  if (isNaN(o.h)) return new Oklab(o.l, 0, 0, o.opacity);
  const h = o.h * radians;
  return new Oklab(o.l, Math.cos(h) * o.c, Math.sin(h) * o.c, o.opacity);
}

define(Oklch, oklch, extend(Color, {
  brighter(k) {
    return new Oklch(this.l + K * (k == null ? 1 : k), this.c, this.h, this.opacity);
  },
  darker(k) {
    return new Oklch(this.l - K * (k == null ? 1 : k), this.c, this.h, this.opacity);
  },
  rgb() {
    return oklch2lab(this).rgb();
  }
}));
