import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import type { Disbursement, Donation, PublicDonation, PublicStats } from './types';
import { formatDateTimeID, formatRupiah, PAYMENT_STATUS_META } from './format';

export function exportDonationReceiptPDF(donation: Donation) {
  const doc = new jsPDF({ unit: 'mm', format: 'a5' });

  doc.setFillColor(0, 107, 79);
  doc.rect(0, 0, 148, 34, 'F');
  doc.setFillColor(212, 175, 55);
  doc.rect(0, 34, 148, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('SOB', 14, 16);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Soul of Brother — Bukti Transaksi Donasi', 14, 24);

  doc.setTextColor(14, 36, 28);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Rincian Bukti Donasi', 14, 48);

  const statusLabel = PAYMENT_STATUS_META[donation.paymentStatus]?.label || donation.paymentStatus;

  const rows: [string, string][] = [
    ['Nomor Referensi', donation.paymentReference],
    ['ID Transaksi', donation.id],
    ['Tanggal Transaksi', formatDateTimeID(donation.createdAt)],
    ['Program Sosial', donation.programTitle],
    ['Nama di Publik', donation.isAnonymous ? 'Hamba Allah (Anonim)' : donation.donorDisplayName],
    ['Nominal Donasi', formatRupiah(donation.amount)],
    ['Metode Pembayaran', donation.paymentMethod],
    ['Status', statusLabel],
    ['Penyedia', donation.provider],
  ];

  autoTable(doc, {
    startY: 53,
    body: rows,
    theme: 'striped',
    headStyles: { fillColor: [0, 107, 79] },
    styles: { fontSize: 9, cellPadding: 3 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 46, textColor: [0, 107, 79] },
      1: { cellWidth: 74 },
    },
    margin: { left: 14, right: 14 },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 140;

  doc.setFontSize(8.5);
  doc.setTextColor(82, 103, 94);
  if (donation.paymentStatus === 'diverifikasi') {
    doc.text(
      'Terima kasih atas kontribusi Anda. Transaksi ini telah diverifikasi resmi oleh pengurus SOB.',
      14,
      finalY + 12,
      { maxWidth: 120 }
    );
  } else {
    doc.text(
      'Dokumen ini adalah bukti pencatatan transaksi. Donasi baru masuk laporan terverifikasi setelah dikonfirmasi pengurus/penyedia pembayaran.',
      14,
      finalY + 12,
      { maxWidth: 120 }
    );
  }

  doc.save(`Bukti-Donasi-${donation.paymentReference}.pdf`);
}

export function exportPublicReportPDF(
  stats: PublicStats,
  donations: PublicDonation[],
  disbursements: Disbursement[],
  filterLabel: string
) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  doc.setFillColor(0, 107, 79);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setFillColor(212, 175, 55);
  doc.rect(0, 32, 210, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('SOB — Soul of Brother', 14, 14);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Laporan Keuangan Transparan (${filterLabel}) — Tanpa Data Pribadi Donatur`, 14, 23);

  const balance = Math.max(0, stats.totalCollected - stats.totalDisbursed);
  autoTable(doc, {
    startY: 42,
    head: [['Total Donasi Masuk', 'Total Tersalurkan', 'Saldo Dana', 'Jumlah Program Aktif']],
    body: [[
      formatRupiah(stats.totalCollected),
      formatRupiah(stats.totalDisbursed),
      formatRupiah(balance),
      String(stats.activePrograms),
    ]],
    headStyles: { fillColor: [0, 107, 79] },
    styles: { fontSize: 10, halign: 'center' },
  });

  const y1 = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 65) + 10;
  doc.setTextColor(14, 36, 28);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Riwayat Pemasukan Terverifikasi', 14, y1);

  autoTable(doc, {
    startY: y1 + 4,
    head: [['Tanggal', 'Donatur (Publik)', 'Program', 'Metode', 'Nominal']],
    body: donations.length
      ? donations.map((d) => [
          formatDateTimeID(d.verifiedAt),
          d.donorLabel,
          d.programTitle,
          d.paymentMethod,
          formatRupiah(d.amount),
        ])
      : [['-', 'Belum ada donasi terverifikasi', '-', '-', 'Rp 0']],
    headStyles: { fillColor: [0, 138, 88] },
    styles: { fontSize: 8.5 },
  });

  const y2 = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 120) + 10;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Riwayat Penyaluran Bantuan', 14, y2);

  autoTable(doc, {
    startY: y2 + 4,
    head: [['Tanggal', 'Program', 'Keterangan', 'Penerima', 'Nominal']],
    body: disbursements.length
      ? disbursements.map((d) => [
          formatDateTimeID(d.createdAt),
          d.programTitle,
          d.description,
          `${d.beneficiariesCount} jiwa`,
          formatRupiah(d.amount),
        ])
      : [['-', 'Belum ada catatan penyaluran', '-', '-', 'Rp 0']],
    headStyles: { fillColor: [0, 107, 79] },
    styles: { fontSize: 8.5 },
  });

  doc.save(`Laporan-Keuangan-SOB-${filterLabel.replace(/\s+/g, '-')}.pdf`);
}

export function exportPublicReportExcel(
  donations: PublicDonation[],
  disbursements: Disbursement[],
  filterLabel: string
) {
  const wb = XLSX.utils.book_new();

  const donationSheet = XLSX.utils.json_to_sheet(
    donations.map((d) => ({
      Tanggal: formatDateTimeID(d.verifiedAt),
      'Donatur (Publik)': d.donorLabel,
      Program: d.programTitle,
      Metode: d.paymentMethod,
      'Nominal (IDR)': d.amount,
    }))
  );
  XLSX.utils.book_append_sheet(wb, donationSheet, 'Donasi Masuk');

  const disbursementSheet = XLSX.utils.json_to_sheet(
    disbursements.map((d) => ({
      Tanggal: formatDateTimeID(d.createdAt),
      Program: d.programTitle,
      Kategori: d.recipientCategory,
      Keterangan: d.description,
      'Penerima Manfaat': d.beneficiariesCount,
      'Nominal (IDR)': d.amount,
      'Disetujui Oleh': d.approvedByName,
    }))
  );
  XLSX.utils.book_append_sheet(wb, disbursementSheet, 'Penyaluran');

  XLSX.writeFile(wb, `Laporan-SOB-${filterLabel.replace(/\s+/g, '-')}.xlsx`);
}
