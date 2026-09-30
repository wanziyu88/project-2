function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open("gridtogether-files", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("files");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(Error("无法访问本地文件存储"));
  });
}
export async function saveFile(file: File, id: string) {
  if (file.size > 20 * 1024 * 1024)
    throw Error("演示版单个文件请控制在 20 MB 以内。");
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("files", "readwrite");
      tx.objectStore("files").put(file, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(Error("文件保存失败，请检查浏览器存储空间。"));
    });
  } finally {
    db.close();
  }
}
export async function downloadFile(id: string, name: string) {
  const db = await database();
  try {
    const file = await new Promise<Blob>((resolve, reject) => {
      const r = db.transaction("files").objectStore("files").get(id);
      r.onsuccess = () =>
        r.result ? resolve(r.result) : reject(Error("文件已不在本地存储中。"));
      r.onerror = () => reject(Error("文件读取失败"));
    });
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } finally {
    db.close();
  }
}
