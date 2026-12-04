import React, { useState, useEffect, useRef } from 'react';
import {
  PenSquare,
  Globe,
  Layers,
  Plus,
  CalendarClock,
  Send,
  Save,
  ImageIcon,
  Upload,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Eye,
  Code,
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Link as LinkIcon,
  Sparkles
} from 'lucide-react';
import { formatDualTime } from '../utils/timetableScheduler';
import { sitesApi, jobsApi } from '../services/api';

export default function ManualBlogCreator({
  sites = [],
  templates = [],
  onCreated,
  onNavigateSites,
  onSiteCategoriesUpdated
}) {
  const [selectedSiteId, setSelectedSiteId] = useState(sites[0]?._id || '');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState(
    templates.find(t => t.isDefault)?._id || templates[0]?._id || ''
  );

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [featuredImageUrl, setFeaturedImageUrl] = useState('');
  const [imageBase64, setImageBase64] = useState('');
  const [imageFilename, setImageFilename] = useState('');
  const [htmlContent, setHtmlContent] = useState(
    '<h2>Introduction</h2>\n<p>Write your blog introduction here...</p>\n\n<h2>Key Insights</h2>\n<p>Add your main points, examples, or steps here...</p>'
  );

  const [editorMode, setEditorMode] = useState('visual');
  const visualEditorRef = useRef(null);
  const latestHtmlRef = useRef(htmlContent);
  const isFocusedInEditorRef = useRef(false);
  const fileInputRef = useRef(null);

  // Schedule state (default: tomorrow 10:00 AM local)
  const getDefaultSchedule = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(10, 0, 0, 0);
    const offset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offset).toISOString().slice(0, 16);
  };
  const [scheduledLocal, setScheduledLocal] = useState(getDefaultSchedule);

  // Inline category creator
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittingAction, setSubmittingAction] = useState(null);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  useEffect(() => {
    if (!selectedSiteId && sites.length > 0) {
      setSelectedSiteId(sites[0]._id);
    }
  }, [sites, selectedSiteId]);

  useEffect(() => {
    if (!selectedTemplateId && templates.length > 0) {
      const def = templates.find(t => t.isDefault) || templates[0];
      setSelectedTemplateId(def._id);
    }
  }, [templates, selectedTemplateId]);

  useEffect(() => {
    if (editorMode === 'visual' && visualEditorRef.current && !isFocusedInEditorRef.current) {
      if (visualEditorRef.current.innerHTML !== htmlContent) {
        visualEditorRef.current.innerHTML = htmlContent;
        latestHtmlRef.current = htmlContent;
      }
    }
  }, [editorMode, htmlContent]);

  const activeSite = sites.find(s => s._id === selectedSiteId) || sites[0];
  const activeCategories = activeSite?.categories || [];

  const handleTitleChange = (val) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
      );
    }
  };

  const getCurrentHtml = () => {
    if (editorMode === 'visual' && visualEditorRef.current) {
      return visualEditorRef.current.innerHTML;
    }
    return latestHtmlRef.current || htmlContent;
  };

  const applyFormat = (cmd, val = null) => {
    document.execCommand(cmd, false, val);
    if (visualEditorRef.current) {
      const updated = visualEditorRef.current.innerHTML;
      latestHtmlRef.current = updated;
      setHtmlContent(updated);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setImageBase64(reader.result);
      setImageFilename(file.name);
      setFeaturedImageUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleCreateCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed || !selectedSiteId) return;
    setIsCreatingCategory(true);
    setError(null);
    try {
      const res = await sitesApi.createCategory(selectedSiteId, trimmed);
      if (onSiteCategoriesUpdated && res.data?.categories) {
        onSiteCategoriesUpdated(selectedSiteId, res.data.categories);
      }
      if (res.data?.category?.id) {
        setSelectedCategoryId(String(res.data.category.id));
      }
      setNewCategoryName('');
      setShowNewCategoryInput(false);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setIsCreatingCategory(false);
    }
  };

  const setPresetTime = (type) => {
    const d = new Date();
    if (type === 'india10') {
      d.setDate(d.getDate() + 1);
      d.setHours(10, 0, 0, 0);
    } else if (type === 'usa9am') {
      d.setDate(d.getDate() + 1);
      d.setHours(19, 30, 0, 0);
    } else if (type === 'plus1h') {
      d.setHours(d.getHours() + 1);
    }
    const offset = d.getTimezoneOffset() * 60000;
    setScheduledLocal(new Date(d.getTime() - offset).toISOString().slice(0, 16));
  };

  const handleSubmit = async (action) => {
    const currentHtml = getCurrentHtml();
    if (!title.trim()) {
      setError('Please enter a Blog Title.');
      return;
    }
    if (!currentHtml.replace(/<[^>]*>/g, '').trim()) {
      setError('Please write some blog content.');
      return;
    }
    if (!selectedSiteId) {
      setError('Please connect a WordPress site first.');
      return;
    }

    const localDateObj = new Date(scheduledLocal);
    if (action === 'future' && isNaN(localDateObj.getTime())) {
      setError('Please choose a valid schedule date & time.');
      return;
    }

    setError(null);
    setSuccessMsg(null);
    setIsSubmitting(true);
    setSubmittingAction(action);

    try {
      const res = await jobsApi.createManual({
        siteId: selectedSiteId,
        templateId: selectedTemplateId || undefined,
        categoryId: selectedCategoryId ? Number(selectedCategoryId) : null,
        keyword: keyword.trim() || title.trim(),
        title: title.trim(),
        slug: slug.trim(),
        metaDescription: metaDescription.trim(),
        htmlContent: currentHtml,
        featuredImageUrl: imageBase64 ? '' : featuredImageUrl.trim(),
        imageBase64: imageBase64 || undefined,
        filename: imageFilename || undefined,
        action,
        scheduledAtUtc: action === 'future' ? localDateObj.toISOString() : null
      });

      setSuccessMsg(res.data.message);
      if (onCreated) {
        onCreated(res.data);
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setIsSubmitting(false);
      setSubmittingAction(null);
    }
  };

  const wordCount = (getCurrentHtml() || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean).length;

  return (
    <div className="max-w-6xl mx-auto space-y-5 pb-12">
      {/* Dark-Slate Header */}
      <div className="relative overflow-hidden rounded-2xl bg-slate-900 text-white p-6 shadow-lg border border-slate-800">
        <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-[#008080]/30 blur-3xl pointer-events-none" />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#008080] flex items-center justify-center shadow-md shrink-0 ring-1 ring-white/15">
              <PenSquare className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-bold tracking-tight text-white">Manual Blog Creator</h2>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#008080]/30 text-teal-200 border border-teal-400/30">
                  Direct Editor
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1 max-w-xl leading-relaxed">
                Write your own custom blog post with rich formatting &amp; featured image, then save as draft, schedule, or publish live to WordPress.
              </p>
            </div>
          </div>

          <div className="px-3.5 py-2 rounded-xl bg-slate-800/90 border border-slate-700/80 text-center min-w-[100px] shrink-0">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Word Count</div>
            <div className="text-base font-extrabold text-teal-300 leading-tight mt-0.5">{wordCount.toLocaleString()}</div>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {sites.length === 0 && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-amber-600 shrink-0" />
            <span>No WordPress site connected yet. Connect your site first to publish or schedule posts.</span>
          </div>
          <button
            onClick={onNavigateSites}
            className="px-3.5 py-1.5 bg-amber-600 text-white font-semibold rounded-lg hover:bg-amber-700 transition cursor-pointer"
          >
            Connect Site
          </button>
        </div>
      )}

      {/* 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (8/12): Title, SEO Meta, Image & Rich Editor */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            {/* Title */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Blog Title (H1) *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. How AI Voice Agents Reduce Support Costs by 60%"
                className="w-full px-3.5 py-2.5 text-sm font-semibold text-slate-900 bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008080]/25 focus:border-[#008080] transition"
              />
            </div>

            {/* Slug + Focus Keyword */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  URL Slug
                </label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value);
                  }}
                  placeholder="how-ai-voice-agents-reduce-costs"
                  className="w-full px-3 py-2 text-xs font-mono text-slate-700 bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008080]/25 focus:border-[#008080]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Focus SEO Keyword
                </label>
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="ai voice agents"
                  className="w-full px-3 py-2 text-xs text-slate-800 bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008080]/25 focus:border-[#008080]"
                />
              </div>
            </div>

            {/* Meta Description */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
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
                placeholder="Write a concise 125-155 character summary for Google search results..."
                className="w-full px-3 py-2 text-xs text-slate-700 bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008080]/25 focus:border-[#008080]"
              />
            </div>

            {/* Featured Image */}
            <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-[#008080]" />
                  <span>Featured Image (Optional)</span>
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1 text-[11px] font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg transition flex items-center gap-1 cursor-pointer"
                >
                  <Upload className="w-3 h-3 text-[#008080]" />
                  <span>Upload Image</span>
                </button>
              </div>
              <div className="flex items-center gap-3">
                {featuredImageUrl && (
                  <img
                    src={featuredImageUrl}
                    alt="Preview"
                    className="w-20 h-12 object-cover rounded-lg border border-slate-200 shrink-0"
                  />
                )}
                <input
                  type="text"
                  value={imageBase64 ? `Uploaded: ${imageFilename}` : featuredImageUrl}
                  onChange={(e) => {
                    setImageBase64('');
                    setImageFilename('');
                    setFeaturedImageUrl(e.target.value);
                  }}
                  placeholder="Upload from computer or paste image URL (https://...)"
                  className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008080]/25 text-slate-700"
                />
              </div>
            </div>
          </div>

          {/* Rich Content Editor */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 flex-wrap">
                {editorMode === 'visual' && (
                  <>
                    <button type="button" onClick={() => applyFormat('bold')} className="p-1.5 hover:bg-slate-200/70 rounded-lg text-slate-700 cursor-pointer" title="Bold"><Bold className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => applyFormat('italic')} className="p-1.5 hover:bg-slate-200/70 rounded-lg text-slate-700 cursor-pointer" title="Italic"><Italic className="w-3.5 h-3.5" /></button>
                    <div className="w-px h-4 bg-slate-300 mx-1" />
                    <button type="button" onClick={() => applyFormat('formatBlock', 'H2')} className="px-2 py-1 hover:bg-slate-200/70 rounded-lg text-xs font-bold text-slate-700 cursor-pointer">H2</button>
                    <button type="button" onClick={() => applyFormat('formatBlock', 'H3')} className="px-2 py-1 hover:bg-slate-200/70 rounded-lg text-xs font-bold text-slate-700 cursor-pointer">H3</button>
                    <button type="button" onClick={() => applyFormat('formatBlock', 'P')} className="px-2 py-1 hover:bg-slate-200/70 rounded-lg text-xs font-medium text-slate-700 cursor-pointer">P</button>
                    <div className="w-px h-4 bg-slate-300 mx-1" />
                    <button type="button" onClick={() => applyFormat('insertUnorderedList')} className="p-1.5 hover:bg-slate-200/70 rounded-lg text-slate-700 cursor-pointer" title="Bullet List"><List className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => applyFormat('insertOrderedList')} className="p-1.5 hover:bg-slate-200/70 rounded-lg text-slate-700 cursor-pointer" title="Numbered List"><ListOrdered className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => applyFormat('formatBlock', 'BLOCKQUOTE')} className="p-1.5 hover:bg-slate-200/70 rounded-lg text-slate-700 cursor-pointer" title="Quote"><Quote className="w-3.5 h-3.5" /></button>
                    <button
                      type="button"
                      onClick={() => {
                        const url = prompt('Enter link URL (https://...)');
                        if (url) applyFormat('createLink', url);
                      }}
                      className="p-1.5 hover:bg-slate-200/70 rounded-lg text-slate-700 cursor-pointer"
                      title="Insert Link"
                    >
                      <LinkIcon className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>

              <div className="flex items-center bg-slate-200/70 p-0.5 rounded-lg">
                <button
                  type="button"
                  onClick={() => setEditorMode('visual')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1 transition cursor-pointer ${
                    editorMode === 'visual' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Visual</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (visualEditorRef.current) {
                      setHtmlContent(visualEditorRef.current.innerHTML);
                    }
                    setEditorMode('html');
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1 transition cursor-pointer ${
                    editorMode === 'html' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  <Code className="w-3.5 h-3.5" />
                  <span>HTML</span>
                </button>
              </div>
            </div>

            {editorMode === 'visual' ? (
              <div
                ref={visualEditorRef}
                contentEditable
                suppressContentEditableWarning
                onFocus={() => {
                  isFocusedInEditorRef.current = true;
                }}
                onBlur={() => {
                  isFocusedInEditorRef.current = false;
                  if (visualEditorRef.current) {
                    setHtmlContent(visualEditorRef.current.innerHTML);
                  }
                }}
                onInput={(e) => {
                  latestHtmlRef.current = e.currentTarget.innerHTML;
                }}
                className="p-6 min-h-[380px] article-preview focus:outline-none text-sm text-slate-800 leading-relaxed"
              />
            ) : (
              <textarea
                rows={16}
                value={htmlContent}
                onChange={(e) => {
                  setHtmlContent(e.target.value);
                  latestHtmlRef.current = e.target.value;
                }}
                className="w-full p-5 text-xs font-mono text-slate-800 bg-slate-50/50 focus:outline-none leading-relaxed"
              />
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (4/12): Site, Category, Schedule & Publish Actions */}
        <div className="lg:col-span-4 space-y-4 sticky top-6">
          {/* Site & Category Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div>
              <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#008080]" />
                <span>WordPress Site</span>
              </label>
              <select
                value={selectedSiteId}
                onChange={(e) => {
                  setSelectedSiteId(e.target.value);
                  setSelectedCategoryId('');
                }}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008080]/25 text-slate-800 font-medium"
              >
                {sites.map(site => (
                  <option key={site._id} value={site._id}>
                    {site.name} ({site.wpUrl})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#008080]" />
                  <span>WordPress Category</span>
                </label>
                {selectedSiteId && (
                  <button
                    type="button"
                    onClick={() => setShowNewCategoryInput(prev => !prev)}
                    className="text-[11px] font-semibold text-[#008080] hover:text-white bg-teal-50 hover:bg-[#008080] px-2 py-0.5 rounded-full border border-teal-200 flex items-center gap-0.5 transition cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>New</span>
                  </button>
                )}
              </div>
              <select
                value={selectedCategoryId}
                onChange={(e) => setSelectedCategoryId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008080]/25 text-slate-800 font-medium"
              >
                <option value="">Uncategorized</option>
                {activeCategories.map(cat => (
                  <option key={cat.id} value={cat.id}>
                    {String(cat.name || '').replace(/&amp;/g, '&')}
                  </option>
                ))}
              </select>

              {showNewCategoryInput && (
                <div className="mt-2 flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleCreateCategory();
                      }
                    }}
                    placeholder="New category..."
                    className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-teal-300 rounded-lg focus:outline-none text-slate-800"
                    disabled={isCreatingCategory}
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={handleCreateCategory}
                    disabled={isCreatingCategory || !newCategoryName.trim()}
                    className="px-2.5 py-1.5 text-xs font-semibold bg-[#008080] text-white rounded-lg disabled:opacity-50 cursor-pointer"
                  >
                    {isCreatingCategory ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Add'}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Scheduler & Publish Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#008080]" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Schedule &amp; Publish</h3>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                Schedule Date &amp; Time (Local)
              </label>
              <input
                type="datetime-local"
                value={scheduledLocal}
                onChange={(e) => setScheduledLocal(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008080]/25 text-slate-800"
              />
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                <span className="text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                  🇮🇳 {formatDualTime(scheduledLocal).ist}
                </span>
                <span className="text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  🇺🇸 {formatDualTime(scheduledLocal).usEt}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <button type="button" onClick={() => setPresetTime('india10')} className="px-2 py-1.5 text-[10px] font-semibold bg-slate-50 hover:bg-teal-50 text-slate-700 hover:text-[#008080] border border-slate-200 rounded-lg transition cursor-pointer">
                🇮🇳 10 AM IST
              </button>
              <button type="button" onClick={() => setPresetTime('usa9am')} className="px-2 py-1.5 text-[10px] font-semibold bg-slate-50 hover:bg-teal-50 text-slate-700 hover:text-[#008080] border border-slate-200 rounded-lg transition cursor-pointer">
                🇺🇸 9 AM ET
              </button>
              <button type="button" onClick={() => setPresetTime('plus1h')} className="px-2 py-1.5 text-[10px] font-semibold bg-slate-50 hover:bg-teal-50 text-slate-700 hover:text-[#008080] border border-slate-200 rounded-lg transition cursor-pointer">
                +1 Hour
              </button>
            </div>

            <div className="pt-2 space-y-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => handleSubmit('publish')}
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 text-xs font-bold text-white bg-[#008080] hover:bg-[#006666] rounded-xl transition flex items-center justify-center gap-2 shadow-xs disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting && submittingAction === 'publish' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>Publish to WordPress Now</span>
              </button>

              <button
                type="button"
                onClick={() => handleSubmit('future')}
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition flex items-center justify-center gap-2 shadow-xs disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting && submittingAction === 'future' ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarClock className="w-4 h-4" />}
                <span>Schedule on WordPress</span>
              </button>

              <button
                type="button"
                onClick={() => handleSubmit('draft')}
                disabled={isSubmitting}
                className="w-full py-2 px-4 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting && submittingAction === 'draft' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>Save as Draft Locally</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
