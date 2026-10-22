import { Color } from "three";

// Per-artwork ink choices. Only the rendered ink changes; source pixels, typography,
// contour UVs and tonal detail are retained. Both flat and curled paper use this code.
export const stickerPalettes = [
  ["#6DA99B", "#E6CFAC"], // sardine tin
  ["#00796F", "#F5C2DD"], // dragon
  ["#00796F", "#F5C2DD"], // plant label
  ["#EFA579", "#6DA99B"], // coffee
  ["#F5C2DD", "#00796F"], // strawberry
  ["#00796F", "#B5DED5"], // orange
  ["#F5C2DD", "#6DA99B"], // apple
  ["#00796F", "#F5C2DD"], // oval lettering
  ["#6DA99B", "#F5C2DD"], // traffic lights
  ["#00796F", "#B5DED5"], // turn it into art
  ["#F5C2DD", "#E6CFAC"], // flower print
  ["#E6CFAC", "#6DA99B"], // cat
  ["#F5C2DD", "#00796F"], // tomato
  ["#6DA99B", "#B5DED5"], // jellyfish
  ["#EFA579", "#F5C2DD"], // goldfish
  ["#6DA99B", "#F5C2DD"], // star
  ["#00796F", "#B5DED5"], // berries
  ["#E6CFAC", "#00796F"], // sardines
  ["#6DA99B", "#F5C2DD"], // blue flower
  ["#E6CFAC", "#B5DED5"], // lemon
  ["#F5C2DD", "#EFA579"], // citrus
  ["#6DA99B", "#F5C2DD"], // fish trio
  ["#F5C2DD", "#00796F"], // mascot
];
const glslColor = (hex: string) =>
  `vec3(${new Color(hex)
    .toArray()
    .map((n) => n.toFixed(6))
    .join(",")})`;
export const stickerColorShader = `
vec3 stickerColor(vec3 source, float id) {
  vec3 primary=${glslColor("#00796F")};
  vec3 accent=${glslColor("#F5C2DD")};
  ${stickerPalettes.map(([a, b], i) => `if(abs(id-${i.toFixed(1)})<.4){primary=${glslColor(a)};accent=${glslColor(b)};}`).join("\n")}
  float hi=max(source.r,max(source.g,source.b));
  float lo=min(source.r,min(source.g,source.b));
  float saturation=(hi-lo)/max(hi,.001);
  float light=sqrt(max(0.,dot(source,vec3(.2126,.7152,.0722))));
  vec3 paper=${glslColor("#FFF9EB")};
  vec3 ink=${glslColor("#395E58")};
  // Neutral print remains readable; saturated color families have separate inks.
  vec3 neutral=mix(ink*.25,paper,pow(light,1.5));
  float cool=smoothstep(-.05,.12,source.b-source.r);
  float green=smoothstep(.02,.16,source.g-max(source.r,source.b));
  vec3 target=mix(primary,accent,cool*(1.-green));
  vec3 printed=mix(ink*.28,target,smoothstep(.05,.63,light));
  printed=mix(printed,paper,smoothstep(.7,1.,light)*.48);
  return mix(neutral,printed,smoothstep(.1,.35,saturation));
}
`;
