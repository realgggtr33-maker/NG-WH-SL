import * as XLSX from 'xlsx';

export function exportToExcel(data: any[], headers: string[], filename: string) {
  // Map data correctly based on headers, but `data` here should preferably be an array of arrays or an array of objects
  // The easiest is just to pass an array of arrays representing rows
  
  const ws = XLSX.utils.aoa_to_sheet([headers, ...data]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
  
  XLSX.writeFile(wb, `${filename}.xlsx`);
}
