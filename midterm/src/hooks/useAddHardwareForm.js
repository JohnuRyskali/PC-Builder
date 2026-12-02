import { useState } from 'react';

export function useAddHardwareForm({ onAdd, onClose, initialItem = null }) {
  const [category, setCategory] = useState(initialItem?.category || 'CPU');
  const [submissionError, setSubmissionError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [name, setName] = useState(initialItem?.name || '');
  const [price, setPrice] = useState(initialItem?.price?.toString() || '');
  const [socket, setSocket] = useState(initialItem?.socket || '');
  const [ramType, setRamType] = useState(initialItem?.ram_type || 'DDR4');
  const [tdp, setTdp] = useState(initialItem?.tdp?.toString() || '');
  const [vram, setVram] = useState(initialItem?.vram?.toString() || '');

  const handleCategoryChange = (event) => {
    setCategory(event.target.value);
    setSocket('');
    setRamType('DDR4');
    setTdp('');
    setVram('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmissionError('');

    if (!name.trim()) return;

    const newItem = {
      id: Date.now(),
      name: name.trim(),
      category,
      price: price ? Number(price) : 100,
    };

    if (category === 'CPU') {
      if (socket) newItem.socket = socket.trim();
      if (tdp) newItem.tdp = Number(tdp);
    } else if (category === 'Motherboard') {
      if (socket) newItem.socket = socket.trim();
      if (ramType) newItem.ram_type = ramType.trim();
    } else if (category === 'Memory') {
      if (ramType) newItem.ram_type = ramType.trim();
    } else if (category === 'Video Card') {
      if (tdp) newItem.tdp = Number(tdp);
      if (vram) newItem.vram = Number(vram);
    }

    try {
      setIsSubmitting(true);
      await onAdd(newItem);
      onClose?.();
    } catch (error) {
      console.error('Failed to save custom hardware:', error);
      setSubmissionError(error.message || 'Failed to save custom hardware.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    category,
    submissionError,
    isSubmitting,
    name,
    setName,
    price,
    setPrice,
    socket,
    setSocket,
    ramType,
    setRamType,
    tdp,
    setTdp,
    vram,
    setVram,
    handleCategoryChange,
    handleSubmit,
  };
}
