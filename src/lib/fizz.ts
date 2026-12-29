// 화면을 누른 자리에서 탄산 기포가 떠올라 톡 터지는 효과
const BUBBLES = 10;
const between = (min: number, max: number) => min + Math.random() * (max - min);

function add(className: string, x: number, y: number, vars: Record<string, string>) {
  const el = document.createElement("span");
  el.className = className;
  el.setAttribute("aria-hidden", "true");
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  for (const [name, value] of Object.entries(vars)) el.style.setProperty(name, value);
  el.addEventListener("animationend", () => el.remove());
  document.body.append(el);
}

export function startFizz() {
  document.addEventListener("pointerdown", ({ clientX: x, clientY: y, isPrimary }) => {
    if (!isPrimary || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    add("fizz-ring", x, y, {});
    for (let i = 0; i < BUBBLES; i++) {
      add("fizz-bubble", x + between(-10, 10), y + between(-6, 6), {
        "--size": `${between(6, 17)}px`,
        "--dx": `${between(-46, 46)}px`,
        "--dy": `${between(-105, -30)}px`,
        "--time": `${between(0.5, 0.95)}s`,
        "--wait": `${between(0, 0.12)}s`,
      });
    }
  });
}
