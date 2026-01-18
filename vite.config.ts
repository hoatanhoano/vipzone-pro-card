
import { defineConfig } from 'vite';

export default defineConfig({
  // base: './' cực kỳ quan trọng để đảm bảo index.html tìm đúng file js/css sau khi build trên môi trường Cloudflare Pages
  base: './',
  build: {
    target: 'esnext',
    outDir: 'dist',
    assetsDir: 'assets',
    // Đảm bảo không tạo ra các đường dẫn tuyệt đối trong file JS/CSS
    cssCodeSplit: true,
    sourcemap: false,
    rollupOptions: {
      input: {
        main: './index.html'
      }
    }
  },
  server: {
    historyApiFallback: true
  }
});
