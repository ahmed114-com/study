self.onmessage = async ({ data: file }) => {
  try {
    const value = JSON.parse(await file.text());
    self.postMessage({ value });
  } catch {
    self.postMessage({
      error: "تعذّرت قراءة ملف JSON. لم تتغير بياناتك الحالية.",
    });
  }
};
