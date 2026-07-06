import { useState, useEffect } from 'react';
import { useAuth } from '../App';
import axios from 'axios';
import { 
  Truck, Package, CheckCircle, Clock, Plus, MapPin, FileText, 
  ScanLine, AlertTriangle, Printer, X, Minus, AlertCircle, Send 
} from 'lucide-react';

export default function Logistics() {
  const { user } = useAuth();
  
  // ... existing states ...
  
  // Tambahkan states baru untuk request restock
  const [stockOptions, setStockOptions] = useState([]);
  const [restockItems, setRestockItems] = useState([{ nama: '', qty: 1 }]);
  const [catatan, setCatatan] = useState('');
  const [loading, setLoading] = useState(false);

  // Load stock options saat component mount
  useEffect(() => {
    loadStockOptions();
  }, []);

  const loadStockOptions = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/stocks');
      setStockOptions(response.data);
    } catch (error) {
      console.error('Error loading stock:', error);
    }
  };

  const addItem = () => {
    setRestockItems([...restockItems, { nama: '', qty: 1 }]);
  };

  const removeItem = (index) => {
    const newItems = restockItems.filter((_, i) => i !== index);
    setRestockItems(newItems);
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...restockItems];
    newItems[index][field] = value;
    setRestockItems(newItems);
  };

  const handleSubmitRestock = async (e) => {
    e.preventDefault();
    
    // Validasi
    const validItems = restockItems.filter(item => item.nama && item.qty > 0);
    if (validItems.length === 0) {
      alert('Pilih minimal 1 bahan baku dengan jumlah yang valid!');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post('http://localhost:5000/api/shipments/request', {
        items: validItems.map(item => ({
          nama: item.nama,
          qty: item.qty
        })),
        catatan: catatan
      });

      // Refresh shipments data
      await loadShipments();
      
      // Reset form
      setRestockItems([{ nama: '', qty: 1 }]);
      setCatatan('');
      setShowRequestModal(false);
      
      // Show success notification (bisa diganti dengan toast notification)
      alert(`✅ Request restock berhasil dibuat!\nKode: ${response.data.data.id}`);
      
    } catch (error) {
      console.error('Error creating request:', error);
      alert('❌ Gagal membuat request restock. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const loadShipments = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/shipments');
      setShipments(response.data);
    } catch (error) {
      console.error('Error loading shipments:', error);
    }
  }
