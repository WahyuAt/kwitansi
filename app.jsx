import React, { useState, useEffect } from 'react';
import { Plus, FileText, Table as TableIcon, Trash2, Edit, Save, X, Download, Image as ImageIcon } from 'lucide-react';

// --- UTILITIES ---

// Fungsi untuk mengubah angka menjadi teks (Terbilang) - DIPERBAIKI
function terbilang(angka) {
  if (angka === 0) return "Nol";
  if (!angka) return "";
  
  let a = Math.abs(angka);
  const words = ["", "Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh", "Sebelas"];
  let result = "";
  
  if (a < 12) result = words[a];
  else if (a < 20) result = terbilang(a - 10) + " Belas";
  else if (a < 100) result = terbilang(Math.floor(a / 10)) + " Puluh" + (a % 10 > 0 ? " " + terbilang(a % 10) : "");
  else if (a < 200) result = "Seratus" + (a - 100 > 0 ? " " + terbilang(a - 100) : "");
  else if (a < 1000) result = terbilang(Math.floor(a / 100)) + " Ratus" + (a % 100 > 0 ? " " + terbilang(a % 100) : "");
  else if (a < 2000) result = "Seribu" + (a - 1000 > 0 ? " " + terbilang(a - 1000) : "");
  else if (a < 1000000) result = terbilang(Math.floor(a / 1000)) + " Ribu" + (a % 1000 > 0 ? " " + terbilang(a % 1000) : "");
  else if (a < 1000000000) result = terbilang(Math.floor(a / 1000000)) + " Juta" + (a % 1000000 > 0 ? " " + terbilang(a % 1000000) : "");
  else if (a < 1000000000000) result = terbilang(Math.floor(a / 1000000000)) + " Milyar" + (a % 1000000000 > 0 ? " " + terbilang(a % 1000000000) : "");
  else if (a < 1000000000000000) result = terbilang(Math.floor(a / 1000000000000)) + " Triliun" + (a % 1000000000000 > 0 ? " " + terbilang(a % 1000000000000) : "");
  
  return result.replace(/\s+/g, ' ').trim();
}

// Fungsi format Rupiah
function formatRupiah(angka) {
  if (!angka) return "0";
  return angka.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

// Fungsi format Tanggal
function formatDate(dateStr) {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

// Custom Hook untuk LocalStorage agar data tidak hilang saat refresh
function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.log(error);
      return initialValue;
    }
  });

  const setValue = (value) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.log(error);
    }
  };
  return [storedValue, setValue];
}


// --- MAIN COMPONENT ---
export default function App() {
  const [activeTab, setActiveTab] = useState('data'); // 'data' atau 'kwitansi'
  const [isPdfReady, setIsPdfReady] = useState(false);
  const [watermarkUrl, setWatermarkUrl] = useState(null);

  // Inisialisasi library html2pdf
  useEffect(() => {
    const script = document.createElement('script');
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js";
    script.async = true;
    script.onload = () => setIsPdfReady(true);
    document.body.appendChild(script);
    return () => { document.body.removeChild(script); }
  }, []);
  
  // State untuk data dengan default meniru file Excel pengguna
  const [records, setRecords] = useLocalStorage('kwitansi_records', [
    {
      id: 1,
      noKw: "KW.MN001",
      dari: "CV. NURIL SAKTI",
      jumlah: 50000000,
      keperluan: "Success fee konsultan hukum",
      tempat: "Jakarta",
      tanggalKw: "2026-06-05",
      tanggalBayar: "2026-06-05",
      penerima: "CV. NURIL SAKTI"
    }
  ]);

  const [selectedRecordId, setSelectedRecordId] = useState(records.length > 0 ? records[0].id : null);
  
  // State untuk form input baru
  const [formData, setFormData] = useState({
    noKw: '', dari: '', jumlah: '', keperluan: '', tempat: '', tanggalKw: '', tanggalBayar: '', penerima: ''
  });
  
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState(null);

  // Signatures State (Bisa diubah di layar kwitansi jika ada penyesuaian minor)
  const [signatures, setSignatures] = useLocalStorage('kwitansi_signatures', {
    penyetujuJabatan: "Advokat",
    penyetujuNama: "Muhjir Nabiu, S.H., M.H."
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSignatureChange = (e) => {
    const { name, value } = e.target;
    setSignatures({ ...signatures, [name]: value });
  };

  const handleWatermarkUpload = (e) => {
    if (e.target.files && e.target.files[0]) {
      setWatermarkUrl(URL.createObjectURL(e.target.files[0]));
    }
  };

  const removeWatermark = () => {
    setWatermarkUrl(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isEditing) {
      setRecords(records.map(r => r.id === editId ? { ...formData, id: editId } : r));
      setIsEditing(false);
      setEditId(null);
    } else {
      const newId = records.length > 0 ? Math.max(...records.map(r => r.id)) + 1 : 1;
      setRecords([...records, { ...formData, id: newId }]);
    }
    setFormData({ noKw: '', dari: '', jumlah: '', keperluan: '', tempat: '', tanggalKw: '', tanggalBayar: '', penerima: '' });
  };

  const editRecord = (record) => {
    setFormData(record);
    setIsEditing(true);
    setEditId(record.id);
  };

  const deleteRecord = (id) => {
    if(confirm('Apakah Anda yakin ingin menghapus data ini?')) {
      const updatedRecords = records.filter(r => r.id !== id);
      setRecords(updatedRecords);
      if(selectedRecordId === id) {
        setSelectedRecordId(updatedRecords.length > 0 ? updatedRecords[0].id : null);
      }
    }
  };

  const viewKwitansi = (id) => {
    setSelectedRecordId(id);
    setActiveTab('kwitansi');
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setEditId(null);
    setFormData({ noKw: '', dari: '', jumlah: '', keperluan: '', tempat: '', tanggalKw: '', tanggalBayar: '', penerima: '' });
  };

  const handleDownloadPDF = () => {
    const element = document.getElementById('kwitansi-print-area');
    const dataKwitansi = records.find(r => r.id === selectedRecordId);
    
    const opt = {
      margin:       0.3,
      filename:     `Kwitansi_${dataKwitansi ? dataKwitansi.noKw : 'Download'}.pdf`,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2, useCORS: true },
      jsPDF:        { unit: 'in', format: 'a4', orientation: 'landscape' }
    };
    
    // Fungsi bawaan html2pdf yang telah kita inject
    window.html2pdf().set(opt).from(element).save();
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 font-sans">
      
      {/* Header & Navigation */}
      <div className="bg-blue-800 text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <FileText className="w-6 h-6 text-blue-200" />
              <span className="font-bold text-lg tracking-wide">Aplikasi Kwitansi Pintar</span>
            </div>
            <div className="flex space-x-4">
              <button 
                onClick={() => setActiveTab('data')}
                className={`flex items-center space-x-1 px-4 py-2 rounded-md transition-colors ${activeTab === 'data' ? 'bg-blue-900 shadow-inner' : 'hover:bg-blue-700'}`}
              >
                <TableIcon className="w-4 h-4" />
                <span className="hidden sm:inline">Data Pembayaran</span>
              </button>
              <button 
                onClick={() => setActiveTab('kwitansi')}
                className={`flex items-center space-x-1 px-4 py-2 rounded-md transition-colors ${activeTab === 'kwitansi' ? 'bg-blue-900 shadow-inner' : 'hover:bg-blue-700'}`}
              >
                <FileText className="w-4 h-4" />
                <span className="hidden sm:inline">Cetak Kwitansi</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* --- TAB: DATA PEMBAYARAN --- */}
        {activeTab === 'data' && (
          <div className="space-y-6">
            
            {/* Form Input */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
                {isEditing ? <Edit className="w-5 h-5 mr-2 text-blue-600"/> : <Plus className="w-5 h-5 mr-2 text-blue-600"/>}
                {isEditing ? 'Edit Data Pembayaran' : 'Input Data Pembayaran Baru'}
              </h2>
              
              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">No. Kwitansi</label>
                  <input required type="text" name="noKw" value={formData.noKw} onChange={handleInputChange} placeholder="Contoh: Kw. 001" className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tanggal Kwitansi</label>
                  <input required type="date" name="tanggalKw" value={formData.tanggalKw} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tempat</label>
                  <input required type="text" name="tempat" value={formData.tempat} onChange={handleInputChange} placeholder="Contoh: Jakarta" className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Sudah Terima Dari</label>
                  <input required type="text" name="dari" value={formData.dari} onChange={handleInputChange} placeholder="Nama Instansi/Pihak" className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nama Penerima (TTD)</label>
                  <input required type="text" name="penerima" value={formData.penerima} onChange={handleInputChange} placeholder="Nama yg tanda tangan" className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Jumlah Uang (Rp)</label>
                  <input required type="number" name="jumlah" value={formData.jumlah} onChange={handleInputChange} placeholder="Contoh: 1500000" className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 outline-none" />
                </div>
                <div className="lg:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Untuk Keperluan</label>
                  <input required type="text" name="keperluan" value={formData.keperluan} onChange={handleInputChange} placeholder="Penjelasan rincian pembayaran..." className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">LUNAS Dibayar Pada (Tgl)</label>
                  <input type="date" name="tanggalBayar" value={formData.tanggalBayar} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 outline-none" />
                </div>
                
                <div className="lg:col-span-3 flex justify-end space-x-3 mt-2">
                  {isEditing && (
                    <button type="button" onClick={cancelEdit} className="px-4 py-2 flex items-center bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition">
                      <X className="w-4 h-4 mr-2" /> Batal
                    </button>
                  )}
                  <button type="submit" className="px-6 py-2 flex items-center bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 transition">
                    <Save className="w-4 h-4 mr-2" /> {isEditing ? 'Simpan Perubahan' : 'Simpan Data'}
                  </button>
                </div>
              </form>
            </div>

            {/* Tabel Data */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">No. KW</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Terima Dari</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Jumlah</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Keperluan</th>
                      <th className="px-6 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {records.length === 0 ? (
                      <tr><td colSpan="5" className="px-6 py-8 text-center text-gray-400">Belum ada data kwitansi. Silakan input di atas.</td></tr>
                    ) : (
                      records.map((record) => (
                        <tr key={record.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{record.noKw}</td>
                          <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate" title={record.dari}>{record.dari}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600">Rp {formatRupiah(record.jumlah)}</td>
                          <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate" title={record.keperluan}>{record.keperluan}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium flex justify-center space-x-3">
                            <button onClick={() => viewKwitansi(record.id)} className="text-blue-600 hover:text-blue-900 flex items-center" title="Buka Kwitansi">
                              <FileText className="w-4 h-4 mr-1" /> View
                            </button>
                            <button onClick={() => editRecord(record)} className="text-amber-500 hover:text-amber-700" title="Edit">
                              <Edit className="w-4 h-4" />
                            </button>
                            <button onClick={() => deleteRecord(record.id)} className="text-red-500 hover:text-red-700" title="Hapus">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* --- TAB: CETAK KWITANSI --- */}
        {activeTab === 'kwitansi' && (
          <div className="space-y-6">
            
            {/* Kwitansi Selector & Print Controls */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 flex flex-col md:flex-row justify-between items-center gap-4">
              
              <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
                <div className="w-full sm:w-auto">
                    <label className="font-semibold text-gray-700 block mb-1 text-sm">Pilih Kwitansi:</label>
                    <select 
                    value={selectedRecordId || ''} 
                    onChange={(e) => setSelectedRecordId(Number(e.target.value))}
                    className="w-full sm:w-64 px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 outline-none bg-gray-50"
                    >
                    <option value="" disabled>-- Pilih Kwitansi --</option>
                    {records.map(r => (
                        <option key={r.id} value={r.id}>{r.noKw} - Rp {formatRupiah(r.jumlah)}</option>
                    ))}
                    </select>
                </div>
                
                <div className="w-full sm:w-auto relative">
                    <label className="font-semibold text-gray-700 block mb-1 text-sm">Watermark (Opsional):</label>
                    <div className="flex items-center space-x-2">
                        <label className="cursor-pointer bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-2 rounded-md border border-gray-300 flex items-center transition text-sm">
                            <ImageIcon className="w-4 h-4 mr-2" />
                            {watermarkUrl ? 'Ganti Logo' : 'Upload Logo'}
                            <input type="file" accept="image/*" onChange={handleWatermarkUpload} className="hidden" />
                        </label>
                        {watermarkUrl && (
                            <button onClick={removeWatermark} className="text-red-500 hover:text-red-700 text-sm flex items-center">
                                <X className="w-4 h-4" /> Hapus
                            </button>
                        )}
                    </div>
                </div>
              </div>
              
              <button 
                onClick={handleDownloadPDF}
                disabled={!selectedRecordId || !isPdfReady}
                className="w-full md:w-auto px-6 py-3 bg-red-600 text-white font-medium rounded-md hover:bg-red-700 transition flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
              >
                <Download className="w-5 h-5 mr-2" /> 
                {isPdfReady ? 'Download PDF' : 'Memuat Library...'}
              </button>
            </div>

            {/* Form Pengaturan Tanda Tangan */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
              <h3 className="font-bold text-gray-800 mb-3 text-sm flex items-center">
                <Edit className="w-4 h-4 mr-2 text-blue-600" />
                Pengaturan Pihak Penyetuju (Yang Membayar)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Jabatan Pihak Penyetuju</label>
                  <input
                    type="text"
                    name="penyetujuJabatan"
                    value={signatures.penyetujuJabatan}
                    onChange={handleSignatureChange}
                    placeholder="Contoh: Advokat, Direktur, dll"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 outline-none text-sm bg-gray-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Nama Lengkap & Gelar</label>
                  <input
                    type="text"
                    name="penyetujuNama"
                    value={signatures.penyetujuNama}
                    onChange={handleSignatureChange}
                    placeholder="Contoh: Muhjir Nabiu, S.H., M.H."
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 outline-none text-sm bg-gray-50"
                  />
                </div>
              </div>
            </div>

            {/* PREVIEW KWITANSI */}
            {selectedRecordId ? (
              (() => {
                const data = records.find(r => r.id === selectedRecordId) || records[0];
                return (
                  <div className="bg-gray-200 p-4 sm:p-8 rounded-lg flex justify-center">
                      <div 
                        id="kwitansi-print-area" 
                        className="bg-white shadow-xl p-8 sm:p-12 w-full max-w-[1000px] relative font-serif text-gray-900 overflow-hidden"
                      >
                        
                        {/* Area Watermark */}
                        {watermarkUrl && (
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 opacity-15">
                                <img src={watermarkUrl} alt="Watermark" className="max-w-[70%] max-h-[80%] object-contain" />
                            </div>
                        )}

                        {/* Konten Kwitansi - diberi z-10 agar selalu berada di atas watermark */}
                        <div className="relative z-10">
                            
                            {/* Header Kwitansi */}
                            <div className="flex justify-between items-start mb-8 border-b-4 border-gray-800 pb-4">
                                <div>
                                    <h1 className="text-4xl font-bold tracking-[0.2em] mb-2 uppercase text-gray-900">K W I T A N S I</h1>
                                    <p className="text-lg font-semibold text-gray-800">No. Kw. : {data.noKw}</p>
                                </div>
                            </div>

                            {/* Isi Kwitansi */}
                            <div className="space-y-6 text-base sm:text-lg leading-relaxed text-gray-900">
                            
                                <div className="flex flex-col sm:flex-row">
                                    <div className="sm:w-1/4 font-semibold italic">Sudah terima dari</div>
                                    <div className="sm:w-12 text-center hidden sm:block">:</div>
                                    <div className="sm:w-3/4 border-b-2 border-dotted border-gray-500 pb-1 font-bold">
                                    {data.dari || '-'}
                                    </div>
                                </div>

                                <div className="flex flex-col sm:flex-row items-center">
                                    <div className="sm:w-1/4 font-semibold italic">Jumlah Uang</div>
                                    <div className="sm:w-12 text-center hidden sm:block">:</div>
                                    <div className="sm:w-3/4 pb-1">
                                    <span className="bg-gray-100 border border-gray-800 font-bold px-4 py-2 rounded-sm inline-block shadow-sm">
                                        Rp {formatRupiah(data.jumlah)},-
                                    </span>
                                    </div>
                                </div>

                                <div className="flex flex-col sm:flex-row">
                                    <div className="sm:w-1/4 font-semibold italic">Terbilang</div>
                                    <div className="sm:w-12 text-center hidden sm:block">:</div>
                                    <div className="sm:w-3/4 border-b-2 border-dotted border-gray-500 pb-1 font-bold italic text-blue-900">
                                    == {terbilang(data.jumlah)} Rupiah ==
                                    </div>
                                </div>

                                <div className="flex flex-col sm:flex-row">
                                    <div className="sm:w-1/4 font-semibold italic">Keperluan</div>
                                    <div className="sm:w-12 text-center hidden sm:block">:</div>
                                    <div className="sm:w-3/4 border-b-2 border-dotted border-gray-500 pb-1 h-auto min-h-[3rem]">
                                    {data.keperluan || '-'}
                                    </div>
                                </div>

                            </div>

                            {/* Footer & TTD */}
                            <div className="mt-16 flex flex-col md:flex-row justify-between items-end relative">
                            
                                {/* Lunas stamp text */}
                                <div className="absolute top-1/2 left-[30%] transform -translate-y-1/2 -translate-x-1/2 rotate-[-15deg] opacity-20 pointer-events-none z-0">
                                    {data.tanggalBayar && <span className="text-6xl font-bold border-8 border-gray-900 p-4 rounded text-red-600 uppercase tracking-widest border-red-600">LUNAS</span>}
                                </div>

                                {/* TTD Kiri: Setuju Dibayar (oleh) Advokat */}
                                <div className="mb-6 md:mb-0 w-full sm:w-1/3 text-center relative z-10">
                                    {data.tanggalBayar && (
                                        <div className="mb-8 font-semibold italic underline decoration-gray-400 text-sm">
                                            LUNAS Dibayar Pada {formatDate(data.tanggalBayar)}
                                        </div>
                                    )}
                                    <p className="font-semibold mb-1 text-gray-800">Setuju Dibayar (oleh)</p>
                                    <div className="font-semibold mb-16 text-gray-800">
                                        {signatures.penyetujuJabatan || '..........................'}
                                    </div>
                                    <div className="font-bold underline decoration-solid decoration-1 underline-offset-4 text-gray-900">
                                        {signatures.penyetujuNama || '..........................'}
                                    </div>
                                </div>

                                {/* TTD Kanan: Penerima (Dinamis dari Form) */}
                                <div className="w-full sm:w-1/3 text-center relative z-10">
                                    <p className="mb-6 font-semibold text-gray-800">
                                        {data.tempat || '............'}, {formatDate(data.tanggalKw) || '....................'}
                                    </p>
                                    <p className="font-semibold mb-16 text-gray-800">Penerima</p>
                                    <div className="font-bold underline decoration-solid decoration-1 underline-offset-4 text-gray-900">
                                        {data.penerima || '..........................'}
                                    </div>
                                </div>
                            
                            </div>
                        </div>
                      </div>
                  </div>
                );
              })()
            ) : (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center text-gray-500">
                <FileText className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                <p className="text-lg">Silakan pilih Nomor Kwitansi di atas untuk melihat preview.</p>
              </div>
            )}
            
          </div>
        )}

      </div>
    </div>
  );
}