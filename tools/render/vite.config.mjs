// 그림 제작 도구를 브라우저에 띄우는 개발 서버 설정 (손님 앱과 분리)
import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL(".", import.meta.url));
export default defineConfig({
  root,
  cacheDir: `${root}/../../node_modules/.vite-render`,
  server: { port: 5190, host: "127.0.0.1", hmr: false },
  optimizeDeps: { include: ["three/webgpu", "three/tsl", "three-mesh-bvh", "three-mesh-bvh/webgpu", "three-gpu-pathtracer/webgpu"] },
});
