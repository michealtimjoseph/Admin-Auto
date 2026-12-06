import { Directory, File, Paths } from 'expo-file-system';
import { printToFileAsync } from 'expo-print';
import { isAvailableAsync, shareAsync } from 'expo-sharing';

import { newId } from './model';

export async function saveReport({ html, fileName }: { html: string; fileName: string }) {
  if (!await isAvailableAsync()) throw new Error('Saving and sharing files is unavailable on this device.');

  const { uri } = await printToFileAsync({
    html, width: 595, height: 842, margins: { top: 37, left: 37, right: 37, bottom: 37 },
  });
  const directory = new Directory(Paths.cache, 'transaction-reports', newId());
  directory.create({ intermediates: true });
  const output = new File(directory, fileName + '.pdf');
  await new File(uri).move(output);
  await shareAsync(output.uri, { mimeType: 'application/pdf', dialogTitle: 'Save transaction report', UTI: 'com.adobe.pdf' });
}
