function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open("gridtogether-files", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("files");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(Error("Local file storage is unavailable."));
  });
}
export async function saveFile(file: File, id: string) {
  if (file.size > 20 * 1024 * 1024)
    throw Error("Choose a file that is 20 MB or smaller.");
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("files", "readwrite");
      tx.objectStore("files").put(file, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(Error("Couldn't save the file. Check browser storage."));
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
        r.result ? resolve(r.result) : reject(Error("This file is no longer stored in this browser."));
      r.onerror = () => reject(Error("Couldn't read the file."));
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
