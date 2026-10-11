declare global {
  namespace App {
    interface PageData {
      meta?: { title: string; description: string };
    }
  }
}

export {};
