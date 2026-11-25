import { useState } from 'react';

export function useAddHardwareForm({ onAdd, onClose }) {
  const [category, setCategory] = useState('CPU');
  const [submissionError, setSubmissionError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [socket, setSocket] = useState('');
  const [ramType, setRamType] = useState('DDR4');
  const [tdp, setTdp] = useState('');
  const [vram, setVram] = useState('');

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
