export type Point = [number, number];
export type Piece = [Point, Point, Point];

const ease = (progress: number) => {
  const x = Math.min(1, Math.max(0, progress));
  return x * x * (3 - 2 * x);
};

// Two translations, in order. The lower-right triangle first slides
// between its two neighbors. Only then can those neighbors move together.
export function pieces(a: number, b: number, progress: number): Piece[] {
  const side = a + b,
    first = ease(2 * progress),
    last = ease(2 * progress - 1);
  const x = side - b * first,
    y = side - a * first;
  const dx = a * last,
    dy = b * last;
  return [
    [
      [0, 0],
      [a, 0],
      [0, b],
    ],
    [
      [side, dy],
      [side, dy + a],
      [a, dy],
    ],
    [
      [x, y],
      [x - a, y],
      [x, y - b],
    ],
    [
      [dx, side],
      [dx, b],
      [dx + b, side],
    ],
  ];
}

export function mathHint(a: number, b: number, raw: string) {
  const n = Number(raw.trim().replace(",", "."));
  const area = a * a + b * b;
  if (n === area)
    return (
      area +
      " is the area. What positive number multiplied by itself gives " +
      area +
      "?"
    );
  if (n === a + b)
    return "That’s the distance along both legs. The diagonal is shorter. Square the two lengths before adding.";
  if (n <= Math.max(a, b))
    return (
      "The hypotenuse is the longest side. Look for a length greater than " +
      Math.max(a, b) +
      "."
    );
  if (!Number.isFinite(n))
    return (
      "Enter a number. To find the length, take the square root of " +
      area +
      "."
    );
  if (Math.abs(n - Math.sqrt(area)) < 0.01)
    return (
      "Very close. Round the square root of " + area + " to two decimal places."
    );
  return (
    "Your answer squared should be about " +
    area +
    ". Try taking its square root."
  );
}
