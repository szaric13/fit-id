/** Places a point of the garment picture, with the first row at the top. */
export const bendVertex = `#version 300 es
in vec2 place; in vec3 spot; in vec4 turned; uniform vec2 size; out vec3 at; out vec4 seen;
void main() {
  at = spot;
  seen = turned;
  gl_Position = vec4(place.x / size.x * 2.0 - 1.0, place.y / size.y * 2.0 - 1.0, 0.0, 1.0);
}`;

/**
 * Keeps, for each camera pixel: the light on the fabric, the distance to the
 * edge, a second mask, and how far old clothes are handled. See careAround.
 * On a turned body the fabric slides around it. See Spot.
 */
export const bendFragment = `#version 300 es
precision highp float;
in vec3 at; in vec4 seen; out vec4 result;
uniform sampler2D picture, front;
uniform vec2 shape, extra, size;
uniform float round_, hides, opens, firm;
float tile(vec2 which, float x) {
  return texture(picture, (which + clamp(vec2(x, at.y), 0.008, 0.992)) / vec2(3.0, 2.0)).r;
}
void main() {
  if (seen.w < 0.0) discard;
  float edge = tile(shape, seen.x);
  if (round_ > 0.0) edge = mix(edge, min(tile(shape, seen.y), seen.z), round_);
  float second = tile(extra, seen.x);
  // Nor does the neck opening go beyond the side of the body.
  second = mix(second, min(second, seen.z), round_) * opens;
  if (edge < 0.02 && second < 0.02) discard;
  // Fabric covers what is behind it, but the space around it does not.
  if (firm > 0.0 && edge < 0.5) discard;
  // The body hides the arm that is further away.
  if (hides > 0.0 && texture(front, gl_FragCoord.xy / size).g > mix(1.01, 0.5, hides)) discard;
  // The dark inside of a hood is not visible from the side.
  float fabric = max(tile(vec2(0.0), seen.x), 0.6 * (1.0 - opens));
  result = vec4(fabric, edge, second, at.z);
}`;

export const screenVertex = `#version 300 es
in vec2 place; out vec2 uv;
void main() {
  uv = vec2(place.x, 1.0 - place.y) * 0.5 + vec2(0.5, 0.0);
  gl_Position = vec4(place, 0.0, 1.0);
}`;

/** Puts camera, person and garment together, in the order they are worn. */
export const wearFragment = `#version 300 es
precision highp float;
in vec2 uv; out vec4 result;
uniform sampler2D camera, person, clothesLight, bodyPart, sleevePart, armsSkin;
uniform vec2 size, down, chest;
uniform vec3 crop, color, light;
uniform float unit, soft, inside, seed;
// Yes or no: sleeves with cuffs, hands above everything, a neck that hides
// what is underneath, a garment for the upper body, and one that replaces the
// collar underneath.
uniform float cuffs, armsOnTop, closedNeck, isTop, neckCare;
// How high above the shoulders an old collar can be.
uniform float collarHeight;
// From 0 to 1, whether the body is seen from the side.
uniform float aside;
// Where an old top over trousers ends, in units below the chest.
uniform float topEnds;
uniform vec4 arms[6];
uniform vec3 reach[6];
uniform vec4 legs[2];
uniform float legReach;

float near(vec2 p, vec4 line) {
  vec2 a = p - line.xy;
  vec2 b = line.zw - line.xy;
  return length(a - b * clamp(dot(a, b) / max(dot(b, b), 0.01), 0.0, 1.0));
}
/** Whether old clothes near this edge have to go. */
float beside(vec4 part) {
  float edge = 0.5 - part.a * 0.5;
  return part.a > 0.01 ? smoothstep(edge - 0.02, edge + 0.04, part.g) * step(0.01, part.g) : 0.0;
}
vec2 inCrop(vec2 p) { return (p - crop.xy) / crop.z; }
vec4 personAt(vec2 p) {
  vec2 m = inCrop(p);
  return all(greaterThan(m, vec2(0.0))) && all(lessThan(m, vec2(1.0))) ? texture(person, m) : vec4(0.0);
}
float solid(float edge) { return smoothstep(0.5 - soft, 0.5 + soft, edge); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }

vec3 cloth(float fabric, float shade) {
  float value = fabric * 1.186;
  float top = max(color.r, max(color.g, color.b));
  // Dark fabric shows its folds as faint highlights, white in soft greys.
  float dark = 1.0 - smoothstep(0.1, 0.42, top);
  value = pow(value, mix(1.25, 0.8, smoothstep(0.75, 0.95, top)));
  vec3 base = color * value + dark * max(value - 0.72, 0.0) * 0.14;
  base *= light * shade;
  // Bright fabric keeps its folds instead of turning plain white.
  return mix(base, 0.8 + (base - 0.8) * 0.42, step(0.8, base));
}

/**
 * Looks outward for the nearest background, or for skin, and returns its
 * color. It does not look across the garment. The last value says whether
 * enough was found.
 */
vec4 nearest(vec2 p, bool wantsSkin) {
  vec4 sum = vec4(0.0);
  float hits = 0.0;
  for (int i = 0; i < 16; i++) {
    float angle = (float(i) + 0.25) * 0.3927;
    vec2 way = vec2(cos(angle), sin(angle)) * unit;
    for (int j = 1; j <= 9; j++) {
      float far = 0.015 * float(j) + 0.0012 * float(j * j);
      vec2 q = p + way * far;
      if (max(texture(bodyPart, q / size).g, texture(sleevePart, q / size).g) > 0.52) break;
      // The color comes from a little further away, past the mixed edge.
      vec2 from = q + way * 0.02;
      vec4 other = max(personAt(q), personAt(from));
      if (wantsSkin) other = min(personAt(q), personAt(from));
      if (wantsSkin ? other.g < 0.7 : other.a > 0.12) continue;
      float weight = 1.0 / (far * far);
      sum += vec4(texture(camera, clamp(from / size, 0.001, 0.999)).rgb, 1.0) * weight;
      hits += 1.0;
      break;
    }
  }
  // A small gap at a bent elbow or between the legs is not enough.
  return hits > (wantsSkin ? 0.5 : mix(5.5, 4.5, isTop)) ? vec4(sum.rgb / sum.a, 1.0) : vec4(0.0);
}

void main() {
  vec2 p = uv * size;
  vec3 seen = texture(camera, uv).rgb;
  // Most of the picture is far from the person and stays as it is.
  vec2 m = inCrop(p);
  if (any(lessThan(m, vec2(0.0))) || any(greaterThan(m, vec2(1.0)))) {
    result = vec4(seen, 1.0);
    return;
  }
  vec4 who = personAt(p);
  float face = smoothstep(0.35, 0.65, who.r);
  float skin = smoothstep(0.35, 0.65, who.g);
  // Reaches a little further, so that no rim of the old clothes remains.
  float around = who.b;
  for (int i = 0; i < 4; i++) {
    float angle = float(i) * 1.5708 + 0.7854;
    around = max(around, personAt(p + vec2(cos(angle), sin(angle)) * unit * 0.022).b);
  }
  float old = smoothstep(0.06, 0.3, around) * (1.0 - face) * (1.0 - skin);
  float oldInside = smoothstep(0.35, 0.6, who.b);
  float anyone = smoothstep(0.3, 0.6, who.a);

  float armSkin = 0.0, armSleeve = 0.0, armOld = 0.0, armShade = 0.0;
  for (int i = 0; i < 6; i++) {
    if (reach[i].x <= 0.0) continue;
    float d = near(p, arms[i]);
    // With long sleeves this is a hand, which begins at the cuff.
    vec2 way = normalize(arms[i].zw - arms[i].xy + 0.001);
    float past = mix(1.0, smoothstep(-0.02, 0.02, dot(p - arms[i].xy, way) / unit), cuffs);
    armSkin = max(armSkin, (1.0 - smoothstep(reach[i].x * 0.85, reach[i].x, d)) * past);
    armShade = max(armShade, 1.0 - smoothstep(reach[i].x, reach[i].x * 1.5, d));
    if (reach[i].y <= 0.0) continue;
    armSleeve = max(armSleeve, (1.0 - smoothstep(reach[i].y * 0.85, reach[i].y, d)) * reach[i].z);
    armOld = max(armOld, 1.0 - smoothstep(reach[i].x * 0.85, reach[i].x, d));
  }
  armSkin = max(armSkin, smoothstep(0.2, 0.6, texture(armsSkin, m).r));
  // The rim of a hand is mixed with the clothes behind it, so it is left out.
  float bare = max(smoothstep(0.55, 0.8, who.g) * armSkin, oldInside * armSleeve);

  vec4 body = texture(bodyPart, uv);
  vec4 sleeve = texture(sleevePart, uv);
  float opening = solid(body.b);
  float bodyCover = solid(body.g);
  float sleeveCover = solid(sleeve.g) * sleeve.b;
  float covered = max(bodyCover, sleeveCover);

  // Old clothes that stick out give way to what is behind them. Between arm
  // and body nothing else is visible, so there the garment grows over them.
  float leg = legReach > 0.0 ? min(near(p, legs[0]), near(p, legs[1])) / legReach : 2.0;
  float notLeg = smoothstep(0.85, 1.0, leg);
  float byBody = beside(body) * (1.0 - armOld) * notLeg;
  // Around the waist only the seat of trousers counts, not their legs.
  float bySleeve = beside(sleeve) * notLeg * (isTop > 0.5 ? 1.0 : sleeve.b);
  float inOpening = opening * (1.0 - bodyCover);
  // Collars of old clothes stand up next to the neck.
  vec2 fromChest = (p - chest) / unit;
  float below = dot(fromChest, down);
  float sideways = abs(dot(fromChest, vec2(-down.y, down.x)));
  float byNeck = step(-collarHeight, below) * step(below, -0.02) * step(sideways, 0.5) * neckCare;
  float rest = old * max(max(byBody, bySleeve), byNeck) * (1.0 - (1.0 - closedNeck) * inOpening);
  float more = 0.0, neck = 0.0;
  // At the waist the old outline is the body itself, and the garment follows it.
  // The seat and the legs of trousers share that outline, so there a tie counts
  // as the waist. Otherwise rounding would decide it for every pixel anew.
  float tie = isTop > 0.5 ? 0.0 : 0.04;
  // From the side, the old outline includes an arm.
  bool atWaist = aside < 0.5 && below > 0.35 && body.g > sleeve.g - tie && inOpening < 0.5;
  if (atWaist) more = rest * oldInside;
  else if (rest > 0.01 && covered < 0.99) {
    vec4 other = nearest(p, inOpening > 0.5);
    neck = inOpening * other.a * rest;
    if (other.a < 0.5 && inOpening > 0.5) other = nearest(p, false);
    seen = mix(seen, other.rgb, rest * other.a);
    more = rest * (1.0 - other.a) * oldInside;
  }
  // A sleeve is never narrower than the arm inside it.
  float sleeveMore = bySleeve * skin * step(0.18, sleeve.g) * (1.0 - bodyCover);
  float moreFabric = body.g > 0.02 ? body.r : sleeve.r;

  // Soft shadows of sleeves, chin and hands, and of the hem on the trousers.
  float underSleeve = 0.0, underChin = 0.0, underHand = 0.0, underHem = 0.0;
  if (max(max(covered, anyone), max(more, rest)) > 0.01) {
  for (int i = 0; i < 8; i++) {
    float angle = float(i) * 0.7854;
    vec2 way = vec2(cos(angle), sin(angle)) * unit;
    vec2 q = p + way * 0.045 - down * unit * 0.02;
    underSleeve += solid(texture(sleevePart, q / size).g) / 8.0;
    underHand += smoothstep(0.35, 0.65, personAt(p + way * 0.04 - down * unit * 0.03).g) / 8.0;
  }
  for (int i = 1; i <= 4; i++) {
    float step_ = float(i);
    underChin += smoothstep(0.35, 0.65, personAt(p - down * unit * 0.055 * step_).r) / 4.0;
    underHem += solid(texture(bodyPart, (p - down * unit * 0.022 * step_) / size).g) / 4.0;
  }
  }

  float room = mix(1.0, texture(clothesLight, clamp(m, 0.0, 1.0)).r * 1.992, 0.7);
  float shade = room * (1.0 - 0.32 * underChin) * (1.0 - 0.3 * underHand * armShade);

  vec3 picture = seen * (1.0 - 0.38 * underHem * anyone * (1.0 - bare));
  picture = mix(picture, cloth(inside * 0.843, 1.0), opening * (1.0 - max(max(face, max(skin, neck)), old * (1.0 - closedNeck))));
  picture = mix(picture, cloth(moreFabric, shade), more);
  picture = mix(picture, cloth(body.r, shade * (1.0 - 0.24 * underSleeve)), bodyCover);
  picture = mix(picture, seen, bare * (1.0 - armsOnTop));
  picture = mix(picture, cloth(sleeve.r, shade), max(sleeveCover, sleeveMore));
  picture = mix(picture, seen, bare * armsOnTop);
  // An untucked top hangs over the trousers.
  float hanging = oldInside * step(below, topEnds) * (1.0 - isTop);
  picture = mix(picture, texture(camera, uv).rgb, hanging);
  picture = mix(picture, seen, face);

  // The same faint noise as in a camera picture.
  float worn = max(max(bodyCover, more), max(sleeveCover, sleeveMore)) * (1.0 - face) * (1.0 - bare) * (1.0 - hanging);
  picture += (hash(p) - 0.5) * 0.022 * worn;
  result = vec4(picture, 1.0);
}`;
