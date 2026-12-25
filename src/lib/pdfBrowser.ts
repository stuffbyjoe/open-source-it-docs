import type { TDocumentDefinitions } from 'pdfmake/interfaces';

type PdfMake = {
  addVirtualFileSystem(vfs: Record<string, string>): void;
  createPdf(def: TDocumentDefinitions): { getBuffer(): Promise<Uint8Array> };
};

let loaded: Promise<PdfMake> | null = null;

/** pdfmake and its fonts are large, so they load only when someone generates documents. */
function load(): Promise<PdfMake> {
  loaded ??= (async () => {
    const [{ default: pdfMake }, { default: vfs }] = await Promise.all([
      import('pdfmake/build/pdfmake'),
      import('pdfmake/build/vfs_fonts'),
    ]);
    const pm = pdfMake as PdfMake;
    pm.addVirtualFileSystem(vfs as Record<string, string>);
    return pm;
  })();
  return loaded;
}

export async function renderPdf(def: TDocumentDefinitions): Promise<Uint8Array> {
  const pm = await load();
  return new Uint8Array(await pm.createPdf(def).getBuffer());
}
