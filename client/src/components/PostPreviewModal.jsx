import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Calendar, 
  Clock, 
  Globe, 
  Eye, 
  Code, 
  Edit3,
  Save, 
  Send, 
  CalendarClock, 
  RotateCcw, 
  ExternalLink, 
  ImageIcon, 
  AlertTriangle,
  Loader2,
  CheckCircle2,
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Link as LinkIcon,
  Undo,
  Redo,
  Sparkles,
  Upload,
  Plus,
  Edit2
} from 'lucide-react';
import { formatDualTime } from '../utils/timetableScheduler';
import { sitesApi } from '../services/api';

export default function PostPreviewModal({ isOpen, onClose, job, sites = [], onSave, onSchedule, onUnschedule, onSiteCategoriesUpdated }) {
  if (!isOpen || !job) return null;

  // Form states
  const [title, setTitle] = useState(job.title || job.keyword || '');
  const [slug, setSlug] = useState(job.slug || '');
  const [metaDescription, setMetaDescription] = useState(job.metaDescription || '');
  const [categoryId, setCategoryId] = useState(job.categoryId || '');
  const [featuredImageUrl, setFeaturedImageUrl] = useState(job.featuredImageUrl || '');
  const [htmlContent, setHtmlContent] = useState(job.htmlContent || '');
  
  // Editor mode: 'visual' (WYSIWYG Live Editor) | 'code' (Raw HTML)
  const [editorMode, setEditorMode] = useState('visual');

  // Ref to the contentEditable container
  const visualEditorRef = useRef(null);
  // Ref to hold the latest html without triggering re-renders that reset the cursor
  const latestHtmlRef = useRef(job.htmlContent || '');
  // Ref to track if the user is currently typing/focused inside the visual editor
  const isFocusedInEditorRef = useRef(false);

  // Scheduler state
  const getInitialScheduleTime = () => {
    if (job.scheduledAtUtc) {
      const d = new Date(job.scheduledAtUtc);
      const offset = d.getTimezoneOffset() * 60000;
      return new Date(d.getTime() - offset).toISOString().slice(0, 16);
    }
    const d = new Date();
    d.setHours(d.getHours() + 2);
    const offset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offset).toISOString().slice(0, 16);
  };

  const [scheduledLocal, setScheduledLocal] = useState(getInitialScheduleTime());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRegeneratingImage, setIsRegeneratingImage] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = useRef(null);
  const [actionMessage, setActionMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setErrorMessage('Image file size must be less than 10MB.');
      return;
    }

    setIsUploadingImage(true);
    setErrorMessage(null);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const imageBase64 = reader.result;
        const res = await fetch(`/api/jobs/${job._id}/upload-image`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64,
            filename: file.name
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to upload custom image');

        if (data.featuredImageUrl) {
          setFeaturedImageUrl(data.featuredImageUrl);
          if (data.job?.htmlContent) {
            setHtmlContent(data.job.htmlContent);
          }
          setActionMessage('Custom image uploaded and synchronized successfully!');
          setTimeout(() => setActionMessage(null), 4000);
        }
      } catch (err) {
        setErrorMessage(err.message || 'Image upload failed');
      } finally {
        setIsUploadingImage(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.onerror = () => {
      setErrorMessage('Failed to read image file');
      setIsUploadingImage(false);
    };
    reader.readAsDataURL(file);
  };

  const handleRegenerateImage = async () => {
    setIsRegeneratingImage(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/jobs/${job._id}/regenerate-image`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate 4K image');

      if (data.job?.featuredImageUrl) {
        setFeaturedImageUrl(data.job.featuredImageUrl);
        if (data.job?.htmlContent) {
          setHtmlContent(data.job.htmlContent);
        }
        setActionMessage('Pristine 4K image generated and updated!');
        setTimeout(() => setActionMessage(null), 4000);
      }
    } catch (err) {
      setErrorMessage(err.message || 'Image generation failed');
    } finally {
      setIsRegeneratingImage(false);
    }
  };

  useEffect(() => {
    setTitle(job.title || job.keyword || '');
    setSlug(job.slug || '');
    setMetaDescription(job.metaDescription || '');
    setCategoryId(job.categoryId || '');
    setFeaturedImageUrl(job.featuredImageUrl || '');
    setHtmlContent(job.htmlContent || '');
    latestHtmlRef.current = job.htmlContent || '';
    if (visualEditorRef.current) {
      visualEditorRef.current.innerHTML = job.htmlContent || '';
    }
    setScheduledLocal(getInitialScheduleTime());
    setActionMessage(null);
    setErrorMessage(null);
  }, [job]);

  // Synchronize visual editor DOM when htmlContent changes externally or when switching to visual mode
  // CRITICAL: NEVER overwrite innerHTML while user is actively focused/typing in the visual editor!
  useEffect(() => {
    if (visualEditorRef.current && editorMode === 'visual') {
      if (!isFocusedInEditorRef.current) {
        if (visualEditorRef.current.innerHTML !== htmlContent) {
          visualEditorRef.current.innerHTML = htmlContent;
          latestHtmlRef.current = htmlContent;
        }
      }
    }
  }, [editorMode, htmlContent]);

  // Safely get freshest HTML from either the live editor canvas or fallback state
  const getCurrentHtml = () => {
    if (editorMode === 'visual' && visualEditorRef.current) {
      return visualEditorRef.current.innerHTML;
    }
    return latestHtmlRef.current || htmlContent;
  };

  // Handle typing inside contentEditable (WITHOUT resetting caret or triggering reverse typing)
  const handleVisualInput = () => {
    if (visualEditorRef.current) {
      isFocusedInEditorRef.current = true;
      latestHtmlRef.current = visualEditorRef.current.innerHTML;
    }
  };

  // Rich Text Formatting Commands
  const executeCommand = (command, value = null) => {
    document.execCommand(command, false, value);
    if (visualEditorRef.current) {
      latestHtmlRef.current = visualEditorRef.current.innerHTML;
      setHtmlContent(visualEditorRef.current.innerHTML);
    }
  };

  const handleInsertLink = () => {
    const url = prompt('Enter the link destination URL (e.g. /services/custom-software-development or https://...):');
    if (url) {
      executeCommand('createLink', url);
    }
  };

  // Presets
  const applyPreset = (presetType) => {
    const d = new Date();
    if (presetType === '+1hour') {
      d.setHours(d.getHours() + 1);
    } else if (presetType === 'tomorrow-9am') {
      d.setDate(d.getDate() + 1);
      d.setHours(9, 0, 0, 0);
    } else if (presetType === 'tomorrow-6pm') {
      d.setDate(d.getDate() + 1);
      d.setHours(18, 0, 0, 0);
    }
    const offset = d.getTimezoneOffset() * 60000;
    setScheduledLocal(new Date(d.getTime() - offset).toISOString().slice(0, 16));
  };

  // Convert scheduledLocal to UTC
  const localDateObj = new Date(scheduledLocal);
  const isValidDate = !isNaN(localDateObj.getTime());
  const utcDateString = isValidDate ? localDateObj.toISOString().slice(0, 19).replace('T', ' ') + ' UTC' : 'Invalid Date';

  // Available categories from site
  const targetSiteId = job.siteId?._id || job.siteId;
  const matchedSite = sites.find(s => s._id === targetSiteId);
  const siteCategories = matchedSite?.categories || job.siteId?.categories || [];

  // Inline Category Create / Edit states
  const [catEditorMode, setCatEditorMode] = useState(null); // null | 'create' | 'edit'
  const [catNameInput, setCatNameInput] = useState('');
  const [isSavingCategory, setIsSavingCategory] = useState(false);

  const handleOpenCreateCategory = () => {
    setCatNameInput('');
    setCatEditorMode(catEditorMode === 'create' ? null : 'create');
  };

  const handleOpenEditCategory = () => {
    const selectedCat = siteCategories.find(c => String(c.id) === String(categoryId));
    if (!selectedCat) return;
    setCatNameInput(String(selectedCat.name || '').replace(/&amp;/g, '&'));
    setCatEditorMode(catEditorMode === 'edit' ? null : 'edit');
  };

  const handleSaveCategory = async () => {
    const trimmed = catNameInput.trim();
    if (!trimmed || !targetSiteId) return;
    setIsSavingCategory(true);
    setErrorMessage(null);
    try {
      let res;
      if (catEditorMode === 'edit' && categoryId) {
        res = await sitesApi.updateCategory(targetSiteId, categoryId, trimmed);
      } else {
        res = await sitesApi.createCategory(targetSiteId, trimmed);
      }
      if (onSiteCategoriesUpdated && res.data?.categories) {
        onSiteCategoriesUpdated(targetSiteId, res.data.categories);
      }
      if (res.data?.category?.id) {
        setCategoryId(String(res.data.category.id));
      }
      setActionMessage(res.data?.message || 'WordPress category updated!');
      setTimeout(() => setActionMessage(null), 3000);
      setCatEditorMode(null);
      setCatNameInput('');
    } catch (err) {
      setErrorMessage(err.response?.data?.error || err.message);
    } finally {
      setIsSavingCategory(false);
    }
  };

  // Handler: Save Local Changes
  const handleSaveLocal = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const currentHtml = getCurrentHtml();
      const saved = await onSave(job._id, {
        title,
        slug,
        metaDescription,
        categoryId: categoryId ? Number(categoryId) : null,
        featuredImageUrl,
        htmlContent: currentHtml,
        scheduledAtUtc: isValidDate ? new Date(scheduledLocal).toISOString() : null
      });
      setHtmlContent(currentHtml);
      latestHtmlRef.current = currentHtml;
      setActionMessage(saved?.wpSynced ? 'Changes saved & synced to WordPress!' : 'Changes saved locally.');
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to save post');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Global Keyboard Shortcut: Ctrl+S / Cmd+S to save instantly
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveLocal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [title, slug, metaDescription, categoryId, featuredImageUrl, htmlContent, scheduledLocal]);

  // Handler: Schedule on WordPress
  const handleScheduleWp = async (mode = 'future') => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const currentHtml = getCurrentHtml();
      const utcIso = mode === 'publish'
        ? new Date().toISOString()
        : (isValidDate ? new Date(scheduledLocal).toISOString() : null);

      await onSave(job._id, {
        title,
        slug,
        metaDescription,
        categoryId: categoryId ? Number(categoryId) : null,
        featuredImageUrl,
        htmlContent: currentHtml,
        scheduledAtUtc: utcIso
      });
      setHtmlContent(currentHtml);
      latestHtmlRef.current = currentHtml;

      await onSchedule(job._id, {
        mode,
        scheduledAtUtc: utcIso
      });

      setActionMessage(mode === 'publish' ? 'Post published to WordPress!' : 'Post scheduled on WordPress!');
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err) {
      setErrorMessage(err.message || 'WordPress action failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handler: Unschedule to draft
  const handleUnschedule = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await onUnschedule(job._id);
      setActionMessage('Post reverted to draft on WordPress.');
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to unschedule');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 md:p-6">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-7xl h-[94vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Top Header */}
        <div className="px-6 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-3">
            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize tracking-wide ${
              job.status === 'published' ? 'bg-emerald-100 text-emerald-800' :
              job.status === 'scheduled' ? 'bg-teal-100 text-teal-800' :
              job.status === 'ready_to_schedule' ? 'bg-blue-100 text-blue-800' :
              job.status === 'generating' ? 'bg-amber-100 text-amber-800' :
              'bg-slate-200 text-slate-800'
            }`}>
              {job.status.replace(/_/g, ' ')}
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900 leading-tight truncate max-w-xl">
                {title || job.keyword}
              </h2>
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <span>Target: <strong>"{job.keyword}"</strong></span>
                <span>•</span>
                <span>Site: <strong>{job.siteId?.name || 'WordPress'}</strong></span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSaveLocal}
              disabled={isSubmitting}
              className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 active:bg-teal-800 text-white font-semibold rounded-lg text-xs transition flex items-center gap-1.5 shadow-sm disabled:opacity-50"
              title="Save all changes locally"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </>
              )}
            </button>

            {job.wpLiveUrl && (
              <a
                href={job.wpLiveUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-medium text-teal-700 hover:text-teal-800 flex items-center gap-1 bg-teal-50 px-3 py-1.5 rounded-lg border border-teal-200 transition"
              >
                <span>View on WordPress</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Feedback Banners */}
        {actionMessage && (
          <div className="bg-teal-600 text-white text-xs px-6 py-2 flex items-center justify-between font-medium animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{actionMessage}</span>
            </div>
            <button onClick={() => setActionMessage(null)} className="text-white/80 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="bg-rose-50 border-b border-rose-200 text-rose-800 text-xs px-6 py-2.5 flex items-center justify-between font-medium">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button onClick={() => setErrorMessage(null)} className="text-rose-600 hover:text-rose-800">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Split-Screen Modal Body */}
        <div className="flex-1 flex overflow-hidden">
          
          {/* LEFT PANE: Live Visual Editor & Metadata (65% width) */}
          <div className="w-full lg:w-[65%] border-r border-slate-200 flex flex-col overflow-hidden bg-white">
            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              
              {/* Title Input */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Article Title (H1)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2 text-base font-semibold text-slate-900 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 bg-slate-50/50 focus:bg-white transition"
                  placeholder="Enter high-CTR SEO title..."
                />
              </div>

              {/* Slug and Category Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    URL Slug
                  </label>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono text-slate-700 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 bg-slate-50/50"
                    placeholder="post-url-slug"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      WordPress Category
                    </label>
                    {targetSiteId && (
                      <div className="flex items-center gap-2">
                        {categoryId && (
                          <button
                            type="button"
                            onClick={handleOpenEditCategory}
                            className="text-[11px] font-semibold text-slate-600 hover:text-[#008080] flex items-center gap-0.5 transition cursor-pointer"
                            title="Rename selected WordPress category"
                          >
                            <Edit2 className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleOpenCreateCategory}
                          className="text-[11px] font-semibold text-[#008080] hover:text-[#006666] flex items-center gap-0.5 transition cursor-pointer"
                          title="Create new WordPress category"
                        >
                          <Plus className="w-3 h-3" />
                          <span>New</span>
                        </button>
                      </div>
                    )}
                  </div>
                  <select
                    value={categoryId}
                    onChange={(e) => {
                      setCategoryId(e.target.value);
                      if (catEditorMode === 'edit') setCatEditorMode(null);
                    }}
                    className="w-full px-3 py-2 text-xs text-slate-800 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 bg-slate-50/50"
                  >
                    <option value="">Uncategorized</option>
                    {siteCategories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {String(cat.name || '').replace(/&amp;/g, '&')}
                      </option>
                    ))}
                  </select>
                  {catEditorMode && (
                    <div className="mt-2 flex items-center gap-1.5">
                      <input
                        type="text"
                        value={catNameInput}
                        onChange={(e) => setCatNameInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSaveCategory();
                          }
                        }}
                        placeholder={catEditorMode === 'edit' ? 'Rename category...' : 'New category name...'}
                        className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-teal-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-800"
                        disabled={isSavingCategory}
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={handleSaveCategory}
                        disabled={isSavingCategory || !catNameInput.trim()}
                        className="px-2.5 py-1.5 text-xs font-semibold bg-[#008080] hover:bg-[#006666] text-white rounded-lg disabled:opacity-50 transition flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        {isSavingCategory ? <Loader2 className="w-3 h-3 animate-spin" /> : (catEditorMode === 'edit' ? 'Save' : 'Add')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCatEditorMode(null)}
                        className="px-2 py-1.5 text-xs text-slate-500 hover:text-slate-700 rounded-lg transition cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Meta Description */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    SEO Meta Description
                  </label>
                  <span className={`text-[11px] font-mono ${metaDescription.length > 160 ? 'text-amber-600 font-bold' : 'text-slate-400'}`}>
                    {metaDescription.length} / 160 chars
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs text-slate-700 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 bg-slate-50/50"
                  placeholder="Engaging search snippet summary..."
                />
              </div>

              {/* Featured Image Section */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-teal-600" />
                    Featured Image URL & Preview
                  </label>
                  <span className="text-[11px] text-slate-500">
                    Upload from computer or paste URL
                  </span>
                </div>
                <div className="flex gap-4 items-start">
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="w-32 h-20 bg-slate-200 rounded-lg overflow-hidden shrink-0 border border-slate-300 flex items-center justify-center cursor-pointer relative group transition hover:border-teal-500 shadow-sm"
                    title="Click to upload an image from your computer"
                  >
                    {featuredImageUrl ? (
                      <img 
                        src={featuredImageUrl} 
                        alt="Featured" 
                        className="w-full h-full object-cover transition group-hover:scale-105" 
                        onError={(e) => { e.target.style.display = 'none'; }}
                      />
                    ) : (
                      <span className="text-[10px] text-slate-500">No Image</span>
                    )}
                    <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white text-[10px] font-medium transition backdrop-blur-[1px]">
                      <Upload className="w-4 h-4 mb-0.5" />
                      <span>Upload File</span>
                    </div>
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <input
                      type="url"
                      value={featuredImageUrl}
                      onChange={(e) => {
                        const newUrl = e.target.value;
                        setFeaturedImageUrl(newUrl);
                        if (newUrl && htmlContent) {
                          setHtmlContent(prev => prev.replace(
                            /src=["'](?:\/api\/images\/pollinations[^"']*|https:\/\/image\.pollinations\.ai\/[^"']*|https:\/\/[^"']+\/uploads\/[^"']+)["']/gi,
                            `src="${newUrl}"`
                          ));
                        }
                      }}
                      placeholder="https://images.unsplash.com/photo-..."
                      className="w-full px-3 py-1.5 text-xs text-slate-700 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                    />

                    {/* Hidden file input for native file dialog */}
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleFileUpload} 
                      accept="image/png,image/jpeg,image/webp,image/jpg" 
                      className="hidden" 
                    />

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <p className="text-[11px] text-slate-500">
                        100% Watermark-free 4K visual or custom upload.
                      </p>
                      <div className="flex items-center gap-2">
                        {/* Custom Image Upload Button */}
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={isUploadingImage}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 rounded-lg border border-slate-300 shadow-sm transition disabled:opacity-50"
                          title="Upload image file from your computer"
                        >
                          {isUploadingImage ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-600" />
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-3.5 h-3.5 text-teal-600" />
                              <span>Upload Image</span>
                            </>
                          )}
                        </button>

                        {/* Regenerate Visual Button */}
                        <button
                          type="button"
                          onClick={handleRegenerateImage}
                          disabled={isRegeneratingImage}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg border border-teal-200 transition disabled:opacity-50"
                          title="Generate a brand new domain-accurate 4K visual"
                        >
                          {isRegeneratingImage ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-600" />
                              <span>Generating...</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                              <span>Redo 4K Visual</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* LIVE VISUAL WYSIWYG EDITOR SECTION */}
              <div className="space-y-2">
                
                {/* Editor Header Bar with Live Formatting Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Article Content
                    </span>
                    <span className="text-[10px] font-semibold text-teal-800 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                      {editorMode === 'visual' ? 'Live Visual Edit Mode' : 'Raw HTML Code Mode'}
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      ~{(htmlContent.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean).length).toLocaleString()} Words
                    </span>
                  </div>

                  {/* Mode Selector */}
                  <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setEditorMode('visual')}
                      className={`flex items-center gap-1 px-3 py-1 rounded-md text-xs font-medium transition ${
                        editorMode === 'visual'
                          ? 'bg-white text-teal-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Visual Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditorMode('code')}
                      className={`flex items-center gap-1 px-3 py-1 rounded-md text-xs font-medium transition ${
                        editorMode === 'code'
                          ? 'bg-white text-teal-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Code className="w-3.5 h-3.5" />
                      <span>Raw HTML</span>
                    </button>
                  </div>
                </div>

                {/* VISUAL EDITING FORMATTING TOOLBAR */}
                {editorMode === 'visual' && (
                  <div className="flex flex-wrap items-center gap-1 p-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 text-xs">
                    <button
                      type="button"
                      onClick={() => executeCommand('bold')}
                      className="p-1.5 hover:bg-white hover:text-teal-700 rounded transition border border-transparent hover:border-slate-200"
                      title="Bold (Ctrl+B)"
                    >
                      <Bold className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => executeCommand('italic')}
                      className="p-1.5 hover:bg-white hover:text-teal-700 rounded transition border border-transparent hover:border-slate-200"
                      title="Italic (Ctrl+I)"
                    >
                      <Italic className="w-4 h-4" />
                    </button>
                    <span className="w-px h-4 bg-slate-200 mx-1" />
                    
                    <button
                      type="button"
                      onClick={() => executeCommand('formatBlock', 'h2')}
                      className="px-2 py-1 font-bold text-xs hover:bg-white hover:text-teal-700 rounded transition border border-transparent hover:border-slate-200"
                      title="Heading 2"
                    >
                      H2
                    </button>
                    <button
                      type="button"
                      onClick={() => executeCommand('formatBlock', 'h3')}
                      className="px-2 py-1 font-semibold text-xs hover:bg-white hover:text-teal-700 rounded transition border border-transparent hover:border-slate-200"
                      title="Heading 3"
                    >
                      H3
                    </button>
                    <button
                      type="button"
                      onClick={() => executeCommand('formatBlock', 'p')}
                      className="px-2 py-1 text-xs hover:bg-white hover:text-teal-700 rounded transition border border-transparent hover:border-slate-200"
                      title="Regular Paragraph"
                    >
                      ¶ Text
                    </button>
                    <span className="w-px h-4 bg-slate-200 mx-1" />

                    <button
                      type="button"
                      onClick={() => executeCommand('insertUnorderedList')}
                      className="p-1.5 hover:bg-white hover:text-teal-700 rounded transition border border-transparent hover:border-slate-200"
                      title="Bullet List"
                    >
                      <List className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => executeCommand('insertOrderedList')}
                      className="p-1.5 hover:bg-white hover:text-teal-700 rounded transition border border-transparent hover:border-slate-200"
                      title="Numbered List"
                    >
                      <ListOrdered className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => executeCommand('formatBlock', 'blockquote')}
                      className="p-1.5 hover:bg-white hover:text-teal-700 rounded transition border border-transparent hover:border-slate-200"
                      title="Quote Block"
                    >
                      <Quote className="w-4 h-4" />
                    </button>
                    <span className="w-px h-4 bg-slate-200 mx-1" />

                    <button
                      type="button"
                      onClick={handleInsertLink}
                      className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg border border-teal-200 transition"
                      title="Insert or Edit Hyperlink"
                    >
                      <LinkIcon className="w-3.5 h-3.5" />
                      <span>Add Link</span>
                    </button>

                    <div className="ml-auto flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSaveLocal}
                        disabled={isSubmitting}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 active:bg-teal-800 rounded-lg shadow-xs transition disabled:opacity-50"
                        title="Save Changes Locally (Ctrl+S)"
                      >
                        {isSubmitting ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Save className="w-3.5 h-3.5" />
                        )}
                        <span>Save Changes</span>
                      </button>
                      <span className="w-px h-4 bg-slate-200 mx-0.5" />
                      <button
                        type="button"
                        onClick={() => executeCommand('undo')}
                        className="p-1.5 hover:bg-white hover:text-slate-700 rounded transition text-slate-400"
                        title="Undo"
                      >
                        <Undo className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => executeCommand('redo')}
                        className="p-1.5 hover:bg-white hover:text-slate-700 rounded transition text-slate-400"
                        title="Redo"
                      >
                        <Redo className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* THE VISUAL CONTENT-EDITABLE CANVAS */}
                {editorMode === 'visual' ? (
                  <div className="relative space-y-3">
                    <div
                      ref={visualEditorRef}
                      contentEditable={true}
                      suppressContentEditableWarning={true}
                      onFocus={() => {
                        isFocusedInEditorRef.current = true;
                      }}
                      onBlur={() => {
                        isFocusedInEditorRef.current = false;
                        if (visualEditorRef.current) {
                          const val = visualEditorRef.current.innerHTML;
                          latestHtmlRef.current = val;
                          setHtmlContent(val);
                        }
                      }}
                      onInput={handleVisualInput}
                      className="border border-slate-200 rounded-xl p-6 bg-white min-h-[420px] article-preview article-editor shadow-2xs focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition cursor-text"
                    />
                    
                    {/* Persistent Bottom Quick-Save Bar */}
                    <div className="sticky bottom-0 bg-white/95 backdrop-blur-xs border border-teal-200/90 rounded-xl p-3 flex items-center justify-between shadow-md z-10">
                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
                        <span>Click anywhere inside the text to edit. Shortcut: press <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded font-mono font-bold text-slate-700">Ctrl + S</kbd> to save.</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleSaveLocal}
                        disabled={isSubmitting}
                        className="px-4 py-1.5 bg-teal-600 hover:bg-teal-700 active:bg-teal-800 text-white font-bold rounded-lg text-xs transition flex items-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Saving...</span>
                          </>
                        ) : (
                          <>
                            <Save className="w-3.5 h-3.5" />
                            <span>Save Changes (Ctrl+S)</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <textarea
                      rows={18}
                      value={htmlContent}
                      onChange={(e) => setHtmlContent(e.target.value)}
                      className="w-full p-4 text-xs font-mono bg-slate-900 text-slate-100 rounded-xl border border-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500 leading-relaxed shadow-inner"
                      placeholder="<h2>Heading</h2><p>Article body with <a href='...'>links</a>...</p>"
                    />
                    <div className="text-[11px] text-slate-400 mt-1">
                      Raw HTML Mode: Direct tag editing. Switch to Visual Edit to review typography and layout.
                    </div>
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* RIGHT PANE: Scheduler & WordPress Actions (35% width) */}
          <div className="w-full lg:w-[35%] bg-slate-50 flex flex-col justify-between overflow-y-auto p-6 space-y-6">
            <div className="space-y-6">
              
              {/* Scheduler Panel Card */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <CalendarClock className="w-4 h-4 text-teal-600" />
                    WordPress Scheduler
                  </h3>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                    UTC Synced
                  </span>
                </div>

                {/* Local Date/Time Picker */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Schedule Publish Date & Time (Your Local Time)
                  </label>
                  <input
                    type="datetime-local"
                    value={scheduledLocal}
                    onChange={(e) => setScheduledLocal(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-900 shadow-2xs font-medium"
                  />
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                    <span className="text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                      🇮🇳 {formatDualTime(scheduledLocal).ist}
                    </span>
                    <span className="text-slate-400">↔</span>
                    <span className="text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      🇺🇸 {formatDualTime(scheduledLocal).usEt}
                    </span>
                  </div>
                </div>

                {/* Quick Presets */}
                <div>
                  <span className="text-[11px] font-semibold text-slate-500 block mb-1.5 uppercase tracking-wider">
                    Quick Schedule Presets
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyPreset('+1hour')}
                      className="px-2 py-1.5 text-xs font-medium bg-slate-50 hover:bg-teal-50 hover:text-teal-700 text-slate-700 rounded-lg border border-slate-200 transition text-center"
                    >
                      +1 Hour
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset('tomorrow-9am')}
                      className="px-2 py-1.5 text-xs font-medium bg-slate-50 hover:bg-teal-50 hover:text-teal-700 text-slate-700 rounded-lg border border-slate-200 transition text-center"
                    >
                      Tmrw 9 AM
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset('tomorrow-6pm')}
                      className="px-2 py-1.5 text-xs font-medium bg-slate-50 hover:bg-teal-50 hover:text-teal-700 text-slate-700 rounded-lg border border-slate-200 transition text-center"
                    >
                      Tmrw 6 PM
                    </button>
                  </div>
                </div>

                {/* Live UTC Conversion Preview */}
                <div className="p-3 bg-teal-50/70 border border-teal-200 rounded-xl text-xs space-y-1">
                  <div className="flex items-center justify-between text-teal-900 font-semibold">
                    <span>WordPress REST API (date_gmt):</span>
                  </div>
                  <div className="font-mono text-teal-800 text-sm font-bold bg-white/70 px-2 py-1 rounded border border-teal-200/50">
                    {utcDateString}
                  </div>
                  <p className="text-[10px] text-teal-700">
                    WordPress automatically publishes at this exact UTC time.
                  </p>
                </div>
              </div>

              {/* WordPress Site Details & Post ID */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Connected Site:</span>
                  <span className="font-semibold text-slate-900">{job.siteId?.name || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">WP Site URL:</span>
                  <span className="font-mono text-slate-700 truncate max-w-[180px]">{job.siteId?.wpUrl || 'N/A'}</span>
                </div>
                {job.wpPostId && (
                  <div className="flex justify-between pt-1 border-t border-slate-100">
                    <span className="text-slate-500">WordPress Post ID:</span>
                    <span className="font-bold text-teal-700">#{job.wpPostId}</span>
                  </div>
                )}
                {job.errorLog && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 mt-2">
                    <strong className="block font-semibold">Previous Error:</strong>
                    <span className="break-all">{job.errorLog}</span>
                  </div>
                )}
              </div>

            </div>

            {/* Action Buttons */}
            <div className="space-y-2.5 pt-4 border-t border-slate-200 sticky bottom-0 bg-slate-50 pb-2 z-10">
              {/* Primary Schedule Button */}
              <button
                type="button"
                onClick={() => handleScheduleWp('future')}
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-700 active:bg-teal-800 text-white font-semibold rounded-xl text-sm transition shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Syncing with WordPress...</span>
                  </>
                ) : (
                  <>
                    <CalendarClock className="w-4 h-4" />
                    <span>{job.status === 'scheduled' ? 'Update Schedule on WP' : 'Schedule on WordPress'}</span>
                  </>
                )}
              </button>

              {/* Publish Immediately Button */}
              <button
                type="button"
                onClick={() => handleScheduleWp('publish')}
                disabled={isSubmitting}
                className="w-full py-2 px-4 bg-slate-900 hover:bg-slate-800 active:bg-black text-white font-medium rounded-xl text-xs transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Publish to WordPress Now</span>
              </button>

              {/* Local Draft & Unschedule Buttons */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleSaveLocal}
                  disabled={isSubmitting}
                  className="flex-1 py-2 px-3 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-medium rounded-xl text-xs transition flex items-center justify-center gap-1.5 shadow-2xs"
                >
                  <Save className="w-3.5 h-3.5 text-slate-500" />
                  <span>Save Draft Locally</span>
                </button>

                {job.status === 'scheduled' && (
                  <button
                    type="button"
                    onClick={handleUnschedule}
                    disabled={isSubmitting}
                    className="py-2 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-medium rounded-xl text-xs transition flex items-center justify-center gap-1.5"
                    title="Revert to Draft on WordPress"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Unschedule</span>
                  </button>
                )}
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
