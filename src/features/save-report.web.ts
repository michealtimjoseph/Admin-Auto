export async function saveReport({ html }: { html: string; fileName: string }) {
  const preview = window.open('', '_blank');
  if (!preview) throw new Error('Allow pop-ups to open the report and save it as a PDF.');
  preview.opener = null;
  preview.document.open();
  preview.document.write(html);
  preview.document.close();
  preview.focus();
  preview.print();
}
