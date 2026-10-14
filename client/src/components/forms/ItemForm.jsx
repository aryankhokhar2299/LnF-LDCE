import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  PlusCircle, 
  MapPin, 
  Calendar, 
  Clock, 
  ShieldCheck, 
  CheckCircle2, 
  Eye, 
  RotateCcw, 
  Sparkles, 
  HelpCircle, 
  AlertCircle, 
  Info, 
  Tag,
  LogIn,
  Loader2
} from 'lucide-react';
import { Card, CardContent } from '../ui/Card';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import ImageUploader from '../ui/ImageUploader';
import PossibleMatchList from '../matching/PossibleMatchList';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';

export const ItemForm = ({
  mode = 'lost', // 'lost' | 'found'
  onSubmitItem
}) => {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const toast = useToast();

  const isLostMode = mode === 'lost';

  const categories = [
    { value: 'Electronics', label: 'Electronics & Gadgets' },
    { value: 'Books', label: 'Academic Books & Notes' },
    { value: 'Stationery', label: 'Stationery & Instruments' },
    { value: 'Laptop', label: 'Laptop & Notebooks' },
    { value: 'Mobile', label: 'Mobile Phone & Accessories' },
    { value: 'Wallet', label: 'Wallet & Purses' },
    { value: 'ID Card', label: 'ID Card & Government Documents' },
    { value: 'Keys', label: 'Vehicle & Locker Keys' },
    { value: 'Accessories', label: 'Watches, Bags & Bottles' },
    { value: 'Other', label: 'Other Miscellaneous' },
  ];

  const buildings = [
    { value: 'Computer Engineering Block', label: 'Computer Engineering Block' },
    { value: 'Workshop', label: 'Mechanical Workshop & Dept' },
    { value: 'Civil Engineering Block', label: 'Civil Engineering Block' },
    { value: 'EC Department', label: 'Electronics & Communication (EC) Block' },
    { value: 'Electrical Department', label: 'Electrical Engineering Block' },
    { value: 'Chemical Department', label: 'Chemical Engineering Block' },
    { value: 'Library', label: 'Central Library' },
    { value: 'Canteen', label: 'College Canteen & Nescafe Area' },
    { value: 'Sports Ground', label: 'Sports Ground & Pavilion' },
    { value: 'Parking Area', label: 'Parking Area (Gate 1 / 2 / 3)' },
    { value: 'Main Gate', label: 'Main Gate / Administrative Building' },
    { value: 'Classroom', label: 'General Classrooms & Lecture Halls' },
  ];

  const custodyOptions = [
    { value: 'Main Security Cabin (Gate No. 1)', label: 'Main Security Cabin (Gate No. 1)' },
    { value: 'Central Library Circulation Desk', label: 'Central Library Circulation Desk' },
    { value: 'Department Administration Office', label: 'Department Administration Office' },
    { value: 'Central Workshop Superintendent Cabin', label: 'Central Workshop Superintendent Cabin' },
    { value: 'With Finder (Safe Custody on Campus)', label: 'With Me (Finder Safe Custody on Campus)' },
  ];

  const contactPreferences = [
    { value: 'safe-custody', label: 'Campus Security / Central Desk (Recommended)' },
    { value: 'portal-chat', label: 'Portal Message / In-App Notification' },
    { value: 'in-person', label: 'In-Person Verification on Campus' },
  ];

  const conditions = [
    { value: 'Like New', label: 'Like New — excellent, scratch-free' },
    { value: 'Good', label: 'Good — minor normal wear' },
    { value: 'Fair', label: 'Fair — noticeable signs of use' },
    { value: 'Damaged / Worn', label: 'Damaged / Worn / Broken parts' },
  ];

  // Default Form State
  const [formData, setFormData] = useState({
    category: 'Electronics',
    title: '',
    // Conditional Electronics/Gadgets
    brand: '',
    model: '',
    color: '',
    condition: 'Good',
    // Conditional Books
    author: '',
    subject: '',
    edition: '',
    // Location & Date
    location: 'Computer Engineering Block',
    subLocation: '',
    date: new Date().toISOString().split('T')[0],
    time: '10:30',
    uniqueMarks: '',
    description: '',
    additionalInfo: '',
    photo: null, // { url, fileName, file }
    contactPreference: isLostMode ? 'portal-chat' : 'safe-custody',
    custodyLocation: 'Main Security Cabin (Gate No. 1)',
  });

  const [errors, setErrors] = useState({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [createdItem, setCreatedItem] = useState(null);
  const [matchedFoundItems, setMatchedFoundItems] = useState([]);

  const isElectronicsType = ['Electronics', 'Laptop', 'Mobile'].includes(formData.category);
  const isBookType = formData.category === 'Books';

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleCategoryChange = (e) => {
    const newCat = e.target.value;
    setFormData((prev) => ({
      ...prev,
      category: newCat,
      brand: '',
      model: '',
      author: '',
      subject: '',
      edition: ''
    }));
    setErrors({});
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = isLostMode ? 'Lost item name is required' : 'Found item name is required';
    }

    if (!formData.category) {
      newErrors.category = 'Please select a category';
    }

    // Conditional: Electronics
    if (isElectronicsType) {
      if (!formData.brand.trim()) {
        newErrors.brand = 'Brand is required for electronics (e.g. boAt, Apple, Casio, Dell)';
      }
      if (!formData.color.trim()) {
        newErrors.color = 'Color is required';
      }
    }

    // Conditional: Books
    if (isBookType) {
      if (!formData.subject.trim()) {
        newErrors.subject = 'Subject or field of study is required (e.g. Engineering Maths, DBMS)';
      }
    }

    if (!formData.location) {
      newErrors.location = isLostMode 
        ? 'Please select the building/block where you last had the item' 
        : 'Please select the building/block where found';
    }

    if (!formData.subLocation.trim()) {
      newErrors.subLocation = isLostMode
        ? 'Specify the last known spot, classroom, lab, or bench'
        : 'Specify the room, lab, or specific spot where found';
    }

    if (!formData.date) {
      newErrors.date = isLostMode ? 'Date lost is required' : 'Date found is required';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Please provide a detailed description';
    } else if (formData.description.trim().length < 10) {
      newErrors.description = 'Description should be at least 10 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!isAuthenticated || !user) {
      toast.error(
        isLostMode
          ? 'You need to log in to your account before you can report a lost item.'
          : 'You need to log in to your account before you can post a found item.',
        'Login Required'
      );
      return;
    }

    if (!validate()) {
      toast.error('Please resolve the highlighted errors before submitting.', 'Incomplete Form');
      return;
    }

    // Default Fallback Images based on category
    const fallbackImages = {
      Electronics: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800&auto=format&fit=crop&q=80',
      Laptop: 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=800&auto=format&fit=crop&q=80',
      Mobile: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800&auto=format&fit=crop&q=80',
      Books: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&auto=format&fit=crop&q=80',
      Stationery: 'https://images.unsplash.com/photo-1517842645767-c639042777db?w=800&auto=format&fit=crop&q=80',
      Wallet: 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=800&auto=format&fit=crop&q=80',
      'ID Card': 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=800&auto=format&fit=crop&q=80',
      Keys: 'https://images.unsplash.com/photo-1582139329536-e7284fece509?w=800&auto=format&fit=crop&q=80',
      Accessories: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=800&auto=format&fit=crop&q=80',
      Other: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&auto=format&fit=crop&q=80',
    };

    const imageId = formData.photo?.imageId || null;
    const imageUrl = formData.photo?.url || fallbackImages[formData.category] || fallbackImages.Other;

    const itemPayload = {
      title: formData.title.trim(),
      category: formData.category,
      brand: formData.brand.trim() || formData.author.trim() || 'General',
      model: formData.model.trim() || formData.edition.trim() || '',
      color: formData.color.trim() || 'Standard',
      condition: formData.condition,
      location: formData.location,
      subLocation: formData.subLocation.trim(),
      uniqueMarks: formData.uniqueMarks.trim(),
      description: formData.description.trim(),
      additionalInfo: formData.additionalInfo.trim(),
      contactPreference: formData.contactPreference,
      postedBy: user?.name || (isLostMode ? 'Student Member' : 'Campus Finder'),
      userRole: user?.role === 'staff' ? 'Staff / Faculty Member' : 'Student (LDCE Member)',
      imageId,
      image: imageUrl,
      tags: [formData.category.toLowerCase(), formData.title.toLowerCase()],
      ...(isLostMode
        ? {
            type: 'lost',
            dateLost: formData.date,
            timeLost: formData.time,
            lastKnownLocation: `${formData.location} (${formData.subLocation.trim()})`,
          }
        : {
            type: 'found',
            dateFound: `Today at ${formData.time || '12:00'}`,
            timeFound: formData.time,
            custodyLocation: formData.custodyLocation,
          })
    };

    if (onSubmitItem) {
      try {
        const result = await onSubmitItem(itemPayload);
        if (result) {
          setCreatedItem(result.createdItem || result);
          if (result.matches) {
            setMatchedFoundItems(result.matches);
          }
        }
      } catch (err) {
        toast.error(err.message || 'Failed to submit post. Please try again.', 'Submission Error');
        return;
      }
    } else {
      setCreatedItem({ ...itemPayload, id: `item-ldce-${Date.now()}` });
    }

    setIsSubmitted(true);
    toast.success(
      isLostMode
        ? `"${itemPayload.title}" reported. Our matching engine will compare it against found items.`
        : `"${itemPayload.title}" posted to the campus feed.`,
      isLostMode ? 'Lost Item Registered' : 'Found Item Published'
    );
  };

  const handleReset = () => {
    setFormData({
      category: 'Electronics',
      title: '',
      brand: '',
      model: '',
      color: '',
      condition: 'Good',
      author: '',
      subject: '',
      edition: '',
      location: 'Computer Engineering Block',
      subLocation: '',
      date: new Date().toISOString().split('T')[0],
      time: '10:30',
      uniqueMarks: '',
      description: '',
      additionalInfo: '',
      photo: null,
      contactPreference: isLostMode ? 'portal-chat' : 'safe-custody',
      custodyLocation: 'Main Security Cabin (Gate No. 1)',
    });
    setErrors({});
    setIsSubmitted(false);
    setCreatedItem(null);
    setMatchedFoundItems([]);
  };

  // SUCCESS SCREEN: When submitted successfully
  if (isSubmitted && createdItem) {
    return (
      <div className="max-w-2xl mx-auto py-8 space-y-6">
        <Card className={`text-center p-6 sm:p-8 space-y-5 ${isLostMode ? 'border-rose-200' : 'border-emerald-200'}`}>
          <div
            className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto shadow-subtle ${
              isLostMode
                ? 'bg-rose-50 border border-rose-200 text-rose-600'
                : 'bg-emerald-50 border border-emerald-200 text-emerald-600'
            }`}
          >
            {isLostMode ? (
              <HelpCircle className="w-9 h-9 stroke-[2.2]" />
            ) : (
              <CheckCircle2 className="w-9 h-9 stroke-[2.2]" />
            )}
          </div>

          <div className="space-y-1.5">
            <Badge variant={isLostMode ? 'lost' : 'found'} size="md">
              {isLostMode ? 'Lost Item Notice Active' : 'Found Item Notice Active'}
            </Badge>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              {isLostMode ? 'Lost Item Successfully Reported' : 'Found Item Successfully Posted'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
              {isLostMode
                ? 'The more details you provide, the better we can identify a possible match across campus.'
                : 'Thank you for helping keep LDCE honest. Your found post is now live in the campus feed.'}
            </p>
          </div>

          {/* Item Preview Card */}
          <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 text-left space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900 text-sm">{createdItem.title}</span>
              <span className="text-[11px] text-slate-500 font-mono font-medium">#{createdItem.id}</span>
            </div>
            <p className="text-slate-600 line-clamp-2">{createdItem.description}</p>
            
            <div className="pt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-500 text-[11px]">
              <span className="flex items-center gap-1.5">
                <MapPin className={`w-3.5 h-3.5 ${isLostMode ? 'text-rose-600' : 'text-ldce-700'}`} />
                <span>
                  <strong>{isLostMode ? 'Last Known:' : 'Found At:'}</strong>{' '}
                  {createdItem.location} ({createdItem.subLocation || 'Campus'})
                </span>
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  <strong>Date:</strong> {createdItem.dateLost || createdItem.dateFound || 'Recent'}
                </span>
              </span>
            </div>

            {createdItem.uniqueMarks && (
              <div className="pt-1 text-[11px] text-slate-600">
                <strong>Distinct Marks:</strong> {createdItem.uniqueMarks}
              </div>
            )}
          </div>

          {/* Prototype State & Matching System Indicator */}
          <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-lg text-left text-xs text-blue-900 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">
                {isLostMode ? 'Candidate Matching Engine Active (Frontend State)' : 'Local Prototype State Active'}
              </p>
              <p className="text-blue-800/90 leading-relaxed">
                {isLostMode
                  ? 'This record is stored in your local session and indexed for automated candidate matching against items reported found on campus.'
                  : 'This record is stored in your active browser session and immediately available in the feed and details view. Cloud storage and MongoDB will be connected during backend integration.'}
              </p>
            </div>
          </div>

          {/* Candidate Matches Section (if lost mode and matches found) */}
          {isLostMode && matchedFoundItems.length > 0 && (
            <div className="pt-2 text-left">
              <PossibleMatchList
                matches={matchedFoundItems}
                title="Possible Match"
                subtitle="Someone might have found your item."
                threshold={70}
              />
            </div>
          )}

          {/* Action CTAs */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to="/feed" className="w-full sm:w-auto">
              <Button variant="primary" size="md" iconLeft={Eye} className="w-full sm:w-auto">
                {isLostMode ? 'Browse Found Items Feed' : 'View in Campus Feed'}
              </Button>
            </Link>
            <Button
              variant="outline"
              size="md"
              iconLeft={RotateCcw}
              onClick={handleReset}
              className="w-full sm:w-auto"
            >
              {isLostMode ? 'Report Another Lost Item' : 'Post Another Item'}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // 1. Loading State while checking auth
  if (authLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-ldce-700 mb-3" />
        <p className="text-sm font-medium text-slate-600">Checking authorization...</p>
      </div>
    );
  }

  // 2. Unauthenticated State: Clean login-required card
  if (!isAuthenticated || !user) {
    return (
      <div className="max-w-md mx-auto my-16 px-4">
        <Card className="text-center p-8 border border-slate-200 shadow-sm bg-white">
          <div
            className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4 border ${
              isLostMode ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            <LogIn className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">
            Login Required
          </h2>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            {isLostMode
              ? 'You need to log in to your account before you can report a lost item.'
              : 'You need to log in to your account before you can post a found item.'}
          </p>
          <Link to="/login">
            <Button id="login-required-btn" variant="primary" size="md" className="w-full">
              Login
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-10">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Badge variant={isLostMode ? 'lost' : 'found'} dot size="sm">
            {isLostMode ? 'Lost Item Registration' : 'Found Item Registration'}
          </Badge>
          <span className="text-xs text-slate-500 font-medium">L.D. College of Engineering</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          {isLostMode ? 'Report a Lost Item' : 'Post a Found Item'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl leading-relaxed">
          {isLostMode
            ? 'The more details you provide, the better we can identify a possible match across campus.'
            : 'Help its owner find it. Provide accurate descriptions and deposit the item safely.'}
        </p>
      </div>

      {/* Advisory Notice Card */}
      <div
        className={`p-4 rounded-lg border text-xs sm:text-sm flex items-start gap-3 shadow-subtle ${
          isLostMode
            ? 'bg-rose-50/70 border-rose-200 text-rose-950'
            : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
        }`}
      >
        <Sparkles
          className={`w-5 h-5 shrink-0 mt-0.5 ${isLostMode ? 'text-rose-700' : 'text-emerald-700'}`}
        />
        <div className="space-y-1">
          <p className="font-semibold text-xs sm:text-sm">
            {isLostMode
              ? 'LDCE Automated Match Assistant'
              : 'Keep LDCE Trustworthy & Secure'}
          </p>
          <p className="text-xs leading-relaxed text-slate-700">
            {isLostMode
              ? 'Our system indexes your lost report against current and future found item posts across LDCE departments. Distinct characteristics (scratch marks, engravings, case color) make claims seamless.'
              : 'Please refrain from sharing sensitive credentials or private contents publicly. Keep valuable electronics safe with department staff or Security Gate 1.'}
          </p>
        </div>
      </div>

      {/* Main Item Form */}
      <Card>
        <CardContent className="p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-8" noValidate>
            
            {/* Section 1: Item Classification */}
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                  <Tag className="w-4 h-4 text-ldce-700" />
                  1. Classification & Item Name
                </h3>
                <span className="text-[11px] text-slate-500 font-medium">* Required</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Item Category"
                  id="category"
                  name="category"
                  options={categories}
                  value={formData.category}
                  onChange={handleCategoryChange}
                  error={errors.category}
                  required
                />

                <Input
                  label="Item Name / Title"
                  id="title"
                  name="title"
                  placeholder={
                    isLostMode
                      ? 'e.g. Casio fx-991CW Calculator with blue sticker'
                      : 'e.g. Casio fx-991CW Calculator in black casing'
                  }
                  value={formData.title}
                  onChange={handleChange('title')}
                  error={errors.title}
                  helperText="A short, descriptive headline"
                  required
                />
              </div>
            </div>

            {/* Section 2: Conditional Item Specifications */}
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                  2. Detailed Specifications
                </h3>
                <span className="text-[11px] text-slate-500">
                  {isElectronicsType ? 'Electronics Fields' : isBookType ? 'Book Fields' : 'Physical Attributes'}
                </span>
              </div>

              {/* Conditional: Electronics / Gadget Fields */}
              {isElectronicsType && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50/70 p-4 rounded-lg border border-slate-200">
                  <Input
                    label="Brand / Manufacturer"
                    id="brand"
                    name="brand"
                    placeholder="e.g. Casio, Apple, boAt, Dell, HP, Samsung"
                    value={formData.brand}
                    onChange={handleChange('brand')}
                    error={errors.brand}
                    required
                  />

                  <Input
                    label="Model / Variant"
                    id="model"
                    name="model"
                    placeholder="e.g. fx-991CW, AirPods Pro 2, Inspiron 15"
                    value={formData.model}
                    onChange={handleChange('model')}
                    helperText="Model number or version if visible"
                  />

                  <Input
                    label="Color"
                    id="color"
                    name="color"
                    placeholder="e.g. Matte Black, Space Gray, Navy Blue"
                    value={formData.color}
                    onChange={handleChange('color')}
                    error={errors.color}
                    required
                  />

                  <Select
                    label="Condition"
                    id="condition"
                    name="condition"
                    options={conditions}
                    value={formData.condition}
                    onChange={handleChange('condition')}
                    helperText="Physical state of the item"
                  />
                </div>
              )}

              {/* Conditional: Books & Course Notes */}
              {isBookType && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50/70 p-4 rounded-lg border border-slate-200">
                  <Input
                    label="Subject / Title of Study"
                    id="subject"
                    name="subject"
                    placeholder="e.g. Higher Engineering Mathematics, Data Structures"
                    value={formData.subject}
                    onChange={handleChange('subject')}
                    error={errors.subject}
                    required
                  />

                  <Input
                    label="Author / Publication"
                    id="author"
                    name="author"
                    placeholder="e.g. Dr. B.S. Grewal, Khanna Publishers"
                    value={formData.author}
                    onChange={handleChange('author')}
                    helperText="Author name or textbook publisher"
                  />

                  <Input
                    label="Edition / Semester"
                    id="edition"
                    name="edition"
                    placeholder="e.g. 44th Edition / Sem 3 GTU"
                    value={formData.edition}
                    onChange={handleChange('edition')}
                  />

                  <Select
                    label="Condition"
                    id="condition"
                    name="condition"
                    options={conditions}
                    value={formData.condition}
                    onChange={handleChange('condition')}
                  />
                </div>
              )}

              {/* Standard Attributes for Other Categories */}
              {!isElectronicsType && !isBookType && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50/70 p-4 rounded-lg border border-slate-200">
                  <Input
                    label="Color / Exterior Tone"
                    id="color"
                    name="color"
                    placeholder="e.g. Brown leather, Metallic Silver, Maroon"
                    value={formData.color}
                    onChange={handleChange('color')}
                  />

                  <Select
                    label="Condition"
                    id="condition"
                    name="condition"
                    options={conditions}
                    value={formData.condition}
                    onChange={handleChange('condition')}
                  />
                </div>
              )}
            </div>

            {/* Section 3: Campus Location & Timestamp (CRITICAL DISTINCTION) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <MapPin className={`w-4 h-4 ${isLostMode ? 'text-rose-600' : 'text-ldce-700'}`} />
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                    3. {isLostMode ? 'Last Known Location & Time' : 'Found Location & Time'}
                  </h3>
                </div>
                <Badge variant={isLostMode ? 'lost' : 'found'} size="sm">
                  {isLostMode ? 'LAST KNOWN LOCATION' : 'FOUND LOCATION'}
                </Badge>
              </div>

              {/* Explicit Distinguishing Banner */}
              <div
                className={`p-3.5 rounded-lg border text-xs leading-relaxed flex items-start gap-2.5 ${
                  isLostMode
                    ? 'bg-rose-50/60 border-rose-200 text-rose-900'
                    : 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
                }`}
              >
                <Info
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    isLostMode ? 'text-rose-600' : 'text-emerald-600'
                  }`}
                />
                <div>
                  <strong className="block font-semibold uppercase tracking-wide text-[11px] mb-0.5">
                    {isLostMode ? '📍 Critical Distinction: Last Known Location' : '📍 Found Location Notice'}
                  </strong>
                  <span>
                    {isLostMode
                      ? 'This is the LAST spot where you remember possessing or using the item on the LDCE campus. This is explicitly different from a "Found Location" where someone picks it up.'
                      : 'This is the exact spot where the item was discovered on the LDCE campus.'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label={
                    isLostMode
                      ? 'Last Known Department / Block'
                      : 'Found Department / Block'
                  }
                  id="location"
                  name="location"
                  options={buildings}
                  value={formData.location}
                  onChange={handleChange('location')}
                  error={errors.location}
                  required
                />

                <Input
                  label={
                    isLostMode
                      ? 'Last Known Spot / Room / Landmark'
                      : 'Specific Spot / Room / Landmark'
                  }
                  id="subLocation"
                  name="subLocation"
                  placeholder={
                    isLostMode
                      ? 'e.g. Lab 204 desk 3, Library 2nd floor, Canteen table'
                      : 'e.g. Lab 3 under CPU desk, Room 204 4th row, Nescafe counter'
                  }
                  value={formData.subLocation}
                  onChange={handleChange('subLocation')}
                  error={errors.subLocation}
                  helperText="Be as specific as possible to pinpoint location"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label={isLostMode ? 'Date Lost' : 'Date Found'}
                  id="date"
                  name="date"
                  type="date"
                  value={formData.date}
                  onChange={handleChange('date')}
                  icon={Calendar}
                  error={errors.date}
                  required
                />

                <Input
                  label={isLostMode ? 'Approximate Time Lost' : 'Time Found'}
                  id="time"
                  name="time"
                  type="time"
                  value={formData.time}
                  onChange={handleChange('time')}
                  icon={Clock}
                  helperText="Approximate time (e.g. 10:30 AM)"
                />
              </div>
            </div>

            {/* Section 4: Distinguishing Characteristics & Description */}
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                  4. Identifying Characteristics & Context
                </h3>
              </div>

              <Input
                label="Unique Identifying Characteristics"
                id="uniqueMarks"
                name="uniqueMarks"
                placeholder={
                  isLostMode
                    ? 'e.g. Scratches on bottom corner, "RP" initials in silver ink, sticker of Python on case, serial # ends in 402'
                    : 'e.g. Small blue sticker on back, faint scratch near charge port, red lanyard attached'
                }
                value={formData.uniqueMarks}
                onChange={handleChange('uniqueMarks')}
                helperText="Crucial for matching and ownership verification"
              />

              <div className="space-y-1.5">
                <label
                  htmlFor="description"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
                >
                  Full Description & Circumstances <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="description"
                  name="description"
                  rows={4}
                  value={formData.description}
                  onChange={handleChange('description')}
                  placeholder={
                    isLostMode
                      ? 'Describe what happened: when you last used it, where you walked afterward, and any other physical details of the item...'
                      : 'Provide complete details: where it was discovered, how it was lying, its overall appearance...'
                  }
                  className={`w-full rounded-md border p-3 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-ldce-700 focus:border-ldce-700 ${
                    errors.description ? 'border-red-500 bg-red-50/20' : 'border-slate-300'
                  }`}
                  required
                />
                {errors.description && (
                  <p className="text-xs text-red-600 flex items-center gap-1 mt-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {errors.description}
                  </p>
                )}
                <p className="text-[11px] text-slate-500">
                  Minimum 10 characters. Include any relevant contextual facts.
                </p>
              </div>

              {/* Additional Information Field */}
              <div className="space-y-1.5">
                <label
                  htmlFor="additionalInfo"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
                >
                  Additional Information
                </label>
                <textarea
                  id="additionalInfo"
                  name="additionalInfo"
                  rows={2}
                  value={formData.additionalInfo}
                  onChange={handleChange('additionalInfo')}
                  placeholder={
                    isLostMode
                      ? 'e.g. Urgent for GTU exams tomorrow, reward offered, or alternate contact phone...'
                      : 'e.g. Any special notes, case status, or instructions for claiming...'
                  }
                  className="w-full rounded-md border border-slate-300 p-3 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-ldce-700 focus:border-ldce-700"
                />
                <p className="text-[11px] text-slate-500">
                  Optional notes, special circumstances, or verification tips.
                </p>
              </div>
            </div>

            {/* Section 5: Photo Upload (Reusable ImageUploader) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                  5. Reference Photo
                </h3>
                <span className="text-[11px] text-slate-500">Optional but highly recommended</span>
              </div>

              <ImageUploader
                label={isLostMode ? 'Upload Reference Image' : 'Upload Found Item Photo'}
                helperText={
                  isLostMode
                    ? 'Upload a photo of the item from your gallery, invoice picture, or stock reference'
                    : 'Clear photo of the item as found on campus (Max 5MB)'
                }
                value={formData.photo}
                onChange={(photoData) => setFormData((prev) => ({ ...prev, photo: photoData }))}
              />
            </div>

            {/* Section 6: Contact & Custody Handling */}
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                  6. Contact & Claim Verification
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {!isLostMode && (
                  <Select
                    label="Safe Custody Location"
                    id="custodyLocation"
                    name="custodyLocation"
                    options={custodyOptions}
                    value={formData.custodyLocation}
                    onChange={handleChange('custodyLocation')}
                    helperText="Where can the owner inspect or claim this item?"
                    required
                  />
                )}

                <Select
                  label="Contact Preference"
                  id="contactPreference"
                  name="contactPreference"
                  options={contactPreferences}
                  value={formData.contactPreference}
                  onChange={handleChange('contactPreference')}
                  helperText="How should campus members reach out?"
                  required
                />
              </div>

              {/* Campus Integrity Advisory */}
              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded text-xs text-amber-900 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span className="leading-relaxed">
                  <strong>Campus Integrity Advisory:</strong> To safeguard ownership, claimants may be asked to show proof of ownership (e.g. passcode unlock, bill, matching ID card, or distinctive markings).
                </span>
              </div>
            </div>

            {/* Submission Actions */}
            <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate('/feed')}
                className="w-full sm:w-auto"
              >
                Cancel & Return
              </Button>

              <Button
                type="submit"
                variant={isLostMode ? 'primary' : 'primary'}
                size="md"
                iconLeft={isLostMode ? HelpCircle : PlusCircle}
                className="w-full sm:w-auto font-semibold px-6 shadow-subtle"
              >
                {isLostMode ? 'Submit Lost Item Report' : 'Publish Found Item Notice'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default ItemForm;
