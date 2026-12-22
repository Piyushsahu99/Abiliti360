// Orthographic 3D rig. Project each ellipsoid's three rotated axes to get
// the principal axes of its silhouette, including on software-only devices.
type Vec = [number, number, number];
type Paint = [string, string, string, string];
const pearl: Paint = ["#ffffff", "#eefbff", "#a9cdd8", "#477889"];
const teal: Paint = ["#91ffeb", "#1dd2b7", "#007b77", "#004855"];
const amber: Paint = ["#fff8b9", "#ffcf53", "#fa902a", "#ae491c"];
const dark: Paint = ["#316775", "#143946", "#082233", "#04131e"];
const { sin, cos, hypot, atan2, sqrt } = Math;
function rotate([x, y, z]: Vec, yaw: number, tilt: number, pitch: number): Vec {
  const u = x * cos(yaw) + z * sin(yaw),
    w = z * cos(yaw) - x * sin(yaw);
  const v = y * cos(pitch) - w * sin(pitch);
  return [
    u * cos(tilt) - v * sin(tilt),
    u * sin(tilt) + v * cos(tilt),
    y * sin(pitch) + w * cos(pitch),
  ];
}
export type Pose = "ready" | "listening" | "thinking" | "speaking";

export function render(
  c: CanvasRenderingContext2D,
  pose: Pose,
  time: number,
  moving: boolean,
  beat: number,
) {
  const talking = pose === "speaking" && moving,
    hearing = pose === "listening" && moving;
  const t = moving ? time : 0;
  const yaw = -0.13 + (talking ? 0.104 * sin(t * 3) : hearing ? 0.22 : 0);
  const tilt = hearing ? 0.17 : -0.055 + (talking ? 0.065 * sin(t * 4) : 0);
  const pitch = 0.04 + (talking ? 0.075 * sin(t * 4.6) : 0);
  const lift = talking ? 2.4 * sin(t * 4) : 0;
  const head = (p: Vec) => rotate(p, yaw, tilt, pitch);
  const body = (p: Vec) => rotate(p, yaw * 0.5, 0, 0);
  c.setTransform(c.canvas.width / 260, 0, 0, c.canvas.height / 260, 0, 0);
  c.clearRect(0, 0, 260, 260);
  c.translate(130, 105 + lift);
  function solid(
    rig: typeof head,
    pos: Vec,
    radii: Vec,
    colors: Paint,
    roll = 0,
  ) {
    const [x, y] = rig(pos);
    const axes = [
      rig([radii[0] * cos(roll), radii[0] * sin(roll), 0]),
      rig([-radii[1] * sin(roll), radii[1] * cos(roll), 0]),
      rig([0, 0, radii[2]]),
    ];
    let a = 0,
      b = 0,
      d = 0;
    for (const [u, v] of axes) {
      a += u * u;
      b += u * v;
      d += v * v;
    }
    const angle = atan2(2 * b, a - d) / 2;
    const delta = hypot(a - d, 2 * b);
    const major = sqrt((a + d + delta) / 2),
      minor = sqrt(Math.max(0.01, (a + d - delta) / 2));
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(major, minor);
    const lx = -0.36 * cos(angle) - 0.54 * sin(angle),
      ly = 0.36 * sin(angle) - 0.54 * cos(angle);
    const g = c.createRadialGradient(lx, ly, 0.015, lx * 0.26, ly * 0.26, 1.16);
    [0, 0.42, 0.8, 1].forEach((n, i) => g.addColorStop(n, colors[i]));
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, 1, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  function line(points: Vec[], color: string, size: number) {
    c.beginPath();
    points.forEach((p, i) => {
      const [x, y] = head(p);
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    });
    c.lineCap = "round";
    c.lineJoin = "round";
    c.strokeStyle = color;
    c.lineWidth = size;
    c.stroke();
  }
  // Floating base, chest badge and articulated flippers.
  c.fillStyle = "#003c4140";
  c.beginPath();
  c.ellipse(0, 136 - lift, 44, 4, 0, 0, Math.PI * 2);
  c.fill();
  for (const side of [-1, 1]) {
    const raised = side === 1 && (hearing || talking);
    const armRoll = raised ? 1.1 + 0.25 * sin(t * 6) : side * 0.54;
    solid(
      body,
      [side * (raised ? 76 : 56), raised ? 65 : 82, 0],
      [14, 30, 16],
      pearl,
      armRoll,
    );
  }
  solid(body, [0, 78, 0], [45, 46, 38], pearl);
  solid(body, [0, 78, 37], [16, 16, 6], teal);
  solid(body, [0, 78, 42], [7, 7, 3], amber);
  solid(body, [0, 48, 0], [38, 16, 30], dark);
  // Antenna and ear pads.
  line(
    [
      [0, -52, 0],
      [0, -82, 0],
    ],
    "#71cdc9",
    6,
  );
  solid(head, [0, -84, 0], [11, 11, 11], amber);
  for (const side of [-1, 1]) {
    solid(head, [side * 82, 1, 0], [19, 30, 24], teal);
    solid(head, [side * 94, 0, 3], [10, 19, 17], amber);
  }
  solid(head, [0, 0, 0], [86, 65, 67], pearl);
  solid(head, [0, 0, 34], [74, 52, 43], teal);
  solid(head, [0, 0, 37], [71, 49, 44], dark);
  const blink = moving && t % 3.35 > 3.2 ? 0.1 : 1;
  c.save();
  c.shadowColor = "#51ffdc";
  c.shadowBlur = 9;
  for (const side of [-1, 1]) {
    const x = side * 29;
    line(
      [
        [x, -6 - 8 * blink, 75],
        [x, -6 + 8 * blink, 75],
      ],
      "#83fff0",
      10,
    );
    line(
      [
        [side * 39, 12, 70],
        [side * 47, 11, 67],
      ],
      "#ffae91",
      4,
    );
  }
  c.restore();
  const gap = talking
    ? 2 + Math.min(13, beat * 6 + 9 * Math.abs(sin(12 * t) * cos(3 * t)))
    : 0;
  const curve: Vec[] = [];
  for (let i = -14; i <= 14; i++)
    curve.push([i, 16 + (1 - (i / 14) ** 2) * (7 + gap * 0.52), 79]);
  if (talking)
    for (let i = 14; i >= -14; i--)
      curve.push([i, 16 + (1 - (i / 14) ** 2) * (7 - gap), 79]);
  line(curve, "#94ffeb", 4);
  if (talking) {
    c.fillStyle = "#85ffeb";
    c.fill();
  }
  if (hearing || pose === "thinking") {
    for (const side of [-1, 1])
      for (let i = 0; i < 2; i++) {
        c.strokeStyle =
          "rgba(158,255,231," + (0.55 + 0.32 * sin(t * 6 - i)) + ")";
        c.lineWidth = 3;
        c.beginPath();
        c.ellipse(
          side * 93,
          0,
          17 + 8 * i,
          28 + 9 * i,
          0,
          side === 1 ? -0.7 : Math.PI - 0.7,
          side === 1 ? 0.7 : Math.PI + 0.7,
        );
        c.stroke();
      }
  }
}
