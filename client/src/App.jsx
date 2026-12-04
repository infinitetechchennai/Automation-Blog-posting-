import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import DashboardQueue from './components/DashboardQueue';
import ManualBlogCreator from './components/ManualBlogCreator';
import KeywordImporter from './components/KeywordImporter';
import BlogTemplates from './components/BlogTemplates';
import WordPressSettings from './components/WordPressSettings';
import PostPreviewModal from './components/PostPreviewModal';
import BulkSchedulerModal from './components/BulkSchedulerModal';
import Toast from './components/Toast';
import { sitesApi, templatesApi, jobsApi, settingsApi } from './services/api';

const TAB_TO_PATH = {
  queue: '/dashboard',
  manual: '/create',
  importer: '/keywords',
  templates: '/templates',
  wordpress: '/sites'
};

function getTabFromPath(pathname) {
  const clean = (pathname || '/').toLowerCase().replace(/\/+$/, '') || '/';
  if (clean === '/create' || clean === '/manual' || clean === '/new') return 'manual';
  if (clean === '/keywords' || clean === '/keyword' || clean === '/importer') return 'importer';
  if (clean === '/templates' || clean === '/template') return 'templates';
  if (clean === '/sites' || clean === '/wordpress' || clean === '/settings') return 'wordpress';
  return 'queue';
}

export default function App() {
  const [activeTab, setActiveTab] = useState(() => getTabFromPath(window.location.pathname));

  const navigateToTab = useCallback((tabId) => {
    setActiveTab(tabId);
    const targetPath = TAB_TO_PATH[tabId] || '/dashboard';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ tab: tabId }, '', targetPath);
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setActiveTab(getTabFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);
  const [jobs, setJobs] = useState([]);
  const [stats, setStats] = useState(null);
  const [sites, setSites] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [settings, setSettings] = useState(null);

  // Filters
  const [selectedSiteFilter, setSelectedSiteFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [previewJob, setPreviewJob] = useState(null);
  const [isBulkSchedulerOpen, setIsBulkSchedulerOpen] = useState(false);
  const [bulkSchedulerJobs, setBulkSchedulerJobs] = useState([]);

  // Toast notifications
  const [toasts, setToasts] = useState([]);

  const addToast = (type, title, message) => {
    const id = Date.now() + Math.random().toString();
    setToasts(prev => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 5000);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Load all foundational data
  const fetchData = useCallback(async () => {
    try {
      const [sitesRes, templatesRes, settingsRes, statsRes] = await Promise.all([
        sitesApi.getAll(),
        templatesApi.getAll(),
        settingsApi.get(),
        jobsApi.getStats()
      ]);
      setSites(sitesRes.data);
      setTemplates(templatesRes.data);
      setSettings(settingsRes.data);
      setStats(statsRes.data);
    } catch (err) {
      console.error('Error fetching base data:', err);
    }
  }, []);

  // Fetch jobs based on current filters
  const fetchJobs = useCallback(async () => {
    try {
      const params = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      if (selectedSiteFilter !== 'all') params.siteId = selectedSiteFilter;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const res = await jobsApi.getAll(params);
      setJobs(res.data);

      const statsRes = await jobsApi.getStats();
      setStats(statsRes.data);
    } catch (err) {
      console.error('Error fetching jobs:', err);
    }
  }, [statusFilter, selectedSiteFilter, searchQuery]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  // Polling for generating jobs
  useEffect(() => {
    const hasGenerating = jobs.some(j => j.status === 'generating') || stats?.generating > 0;
    if (!hasGenerating) return;

    const interval = setInterval(() => {
      fetchJobs();
    }, 3000);

    return () => clearInterval(interval);
  }, [jobs, stats, fetchJobs]);

  // Helper to safely merge updated job without losing populated siteId/templateId objects
  const mergeJobPreservingRefs = (existing, updated) => ({
    ...existing,
    ...updated,
    siteId: typeof updated.siteId === 'object' && updated.siteId !== null ? updated.siteId : existing.siteId,
    templateId: typeof updated.templateId === 'object' && updated.templateId !== null ? updated.templateId : existing.templateId
  });

  // Handle saving post changes locally (and syncing to WP if already published/scheduled)
  const handleSaveJobLocal = async (id, data) => {
    const res = await jobsApi.update(id, data);
    setJobs(prev => prev.map(j => j._id === id ? mergeJobPreservingRefs(j, res.data) : j));
    if (previewJob && previewJob._id === id) {
      setPreviewJob(prev => prev ? mergeJobPreservingRefs(prev, res.data) : res.data);
    }
    addToast(
      'success',
      res.data.wpSynced ? 'Synced to WordPress' : 'Post Updated',
      res.data.wpSynced
        ? 'Changes saved and updated live on WordPress.'
        : 'Local article content and metadata saved.'
    );
    return res.data;
  };

  // Handle scheduling / publishing post on WordPress
  const handleScheduleJob = async (id, data) => {
    const res = await jobsApi.schedule(id, data);
    setJobs(prev => prev.map(j => j._id === id ? mergeJobPreservingRefs(j, res.data.job) : j));
    if (previewJob && previewJob._id === id) {
      setPreviewJob(prev => prev ? mergeJobPreservingRefs(prev, res.data.job) : res.data.job);
    }
    fetchJobs();
    addToast('success', 'WordPress Synced', res.data.message);
    return res.data;
  };

  // Handle unscheduling post
  const handleUnscheduleJob = async (id) => {
    const res = await jobsApi.unschedule(id);
    setJobs(prev => prev.map(j => j._id === id ? mergeJobPreservingRefs(j, res.data.job) : j));
    if (previewJob && previewJob._id === id) {
      setPreviewJob(prev => prev ? mergeJobPreservingRefs(prev, res.data.job) : res.data.job);
    }
    fetchJobs();
    addToast('info', 'Post Reverted', 'Scheduled post reverted to draft.');
    return res.data;
  };

  // Handle single job generation
  const handleGenerateSingle = async (id) => {
    addToast('info', 'Generating Post', 'AI is crafting content and sourcing media...');
    try {
      const res = await jobsApi.generateSingle(id);
      setJobs(prev => prev.map(j => j._id === id ? res.data : j));
      fetchJobs();
      addToast('success', 'Generation Complete', `Article generated: "${res.data.title}"`);
    } catch (err) {
      addToast('error', 'Generation Error', err.response?.data?.error || err.message);
    }
  };

  // Handle bulk generate all queued
  const handleGenerateAll = async () => {
    try {
      const res = await jobsApi.generateAll();
      addToast('info', 'Batch Processing', res.data.message);
      fetchJobs();
    } catch (err) {
      addToast('error', 'Batch Generation Error', err.response?.data?.error || err.message);
    }
  };

  // Handle deleting a job
  const handleDeleteJob = async (id) => {
    if (!window.confirm('Are you sure you want to delete this post job?')) return;
    try {
      await jobsApi.delete(id);
      setJobs(prev => prev.filter(j => j._id !== id));
      fetchJobs();
      addToast('info', 'Deleted', 'Post job removed from queue.');
    } catch (err) {
      addToast('error', 'Delete Failed', err.message);
    }
  };

  // Handle bulk keyword import
  const handleImportSuccess = async (payload) => {
    const res = await jobsApi.createBulk(payload);
    if (res.data?.updatedCategories && payload.siteId) {
      setSites(prev => prev.map(s => s._id === payload.siteId ? { ...s, categories: res.data.updatedCategories } : s));
    }
    addToast('success', 'Keywords Imported', res.data.message);
    navigateToTab('queue');
    fetchJobs();
  };

  // Handle bulk auto-drip schedule
  const handleBulkSchedule = async ({ jobIds, startDateTimeUtc, intervalHours, customSchedules }) => {
    const res = await jobsApi.bulkSchedule({ jobIds, startDateTimeUtc, intervalHours, customSchedules });
    addToast('success', 'Auto-Drip Scheduled', res.data.message);
    fetchJobs();
  };

  // Handle saving template
  const handleSaveTemplate = async (tmpl) => {
    if (tmpl.id) {
      const res = await templatesApi.update(tmpl.id, tmpl);
      setTemplates(prev => prev.map(t => t._id === tmpl.id ? res.data : t));
      addToast('success', 'Template Updated', `"${res.data.name}" updated successfully.`);
    } else {
      const res = await templatesApi.create(tmpl);
      setTemplates(prev => [res.data, ...prev]);
      addToast('success', 'Template Created', `"${res.data.name}" created successfully.`);
    }
  };

  // Handle deleting template
  const handleDeleteTemplate = async (id) => {
    if (!window.confirm('Are you sure you want to delete this template?')) return;
    try {
      await templatesApi.delete(id);
      setTemplates(prev => prev.filter(t => t._id !== id));
      addToast('info', 'Template Deleted', 'Blog template removed.');
    } catch (err) {
      addToast('error', 'Delete Failed', err.message);
    }
  };

  // Handle adding WordPress site
  const handleAddSite = async (siteData) => {
    const res = await sitesApi.create(siteData);
    setSites(prev => [res.data, ...prev]);
    addToast('success', 'Site Connected', res.data.message || 'WordPress site connected!');
  };

  // Handle testing connection
  const handleTestConnection = async (credentials) => {
    const res = await sitesApi.testConnection(credentials);
    return res.data;
  };

  // Handle syncing categories
  const handleSyncCategories = async (siteId) => {
    try {
      const res = await sitesApi.syncCategories(siteId);
      setSites(prev => prev.map(s => s._id === siteId ? { ...s, categories: res.data.categories } : s));
      addToast('success', 'Categories Synced', res.data.message);
    } catch (err) {
      addToast('error', 'Sync Failed', err.response?.data?.error || err.message);
    }
  };

  // Handle deleting site
  const handleDeleteSite = async (siteId) => {
    if (!window.confirm('Are you sure you want to disconnect this WordPress site?')) return;
    try {
      await sitesApi.delete(siteId);
      setSites(prev => prev.filter(s => s._id !== siteId));
      addToast('info', 'Site Removed', 'WordPress site disconnected.');
    } catch (err) {
      addToast('error', 'Delete Failed', err.message);
    }
  };

  // Handle saving API settings
  const handleSaveSettings = async (keys) => {
    await settingsApi.save(keys);
    const updated = await settingsApi.get();
    setSettings(updated.data);
    addToast('success', 'Settings Saved', 'API credentials safely updated.');
  };

  // Open Bulk Scheduler Modal
  const handleOpenBulkScheduler = (targetJobs) => {
    setBulkSchedulerJobs(targetJobs);
    setIsBulkSchedulerOpen(true);
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      
      {/* Toast Notification Container */}
      <Toast toasts={toasts} onDismiss={removeToast} />

      {/* Left Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={navigateToTab}
        stats={stats}
      />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto h-screen">
        <div className="p-6 md:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'queue' && (
            <DashboardQueue
              jobs={jobs}
              stats={stats}
              sites={sites}
              selectedSiteFilter={selectedSiteFilter}
              setSelectedSiteFilter={setSelectedSiteFilter}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              onRefresh={fetchJobs}
              onOpenPreview={async (job) => {
                setPreviewJob(job);
                if (!job.htmlContent) {
                  try {
                    const res = await jobsApi.getById(job._id);
                    setPreviewJob(res.data);
                  } catch (err) {
                    console.error('Error loading full job details:', err);
                  }
                }
              }}
              onGenerateSingle={handleGenerateSingle}
              onGenerateAll={handleGenerateAll}
              onDeleteJob={handleDeleteJob}
              onScheduleJob={handleScheduleJob}
              onOpenBulkScheduler={handleOpenBulkScheduler}
              onNavigateImporter={() => navigateToTab('importer')}
            />
          )}

          {activeTab === 'manual' && (
            <ManualBlogCreator
              sites={sites}
              templates={templates}
              onCreated={(data) => {
                addToast('success', 'Blog Post Created', data.message);
                fetchJobs();
                navigateToTab('queue');
              }}
              onNavigateSites={() => navigateToTab('wordpress')}
              onSiteCategoriesUpdated={(siteId, categories) => {
                setSites(prev => prev.map(s => s._id === siteId ? { ...s, categories } : s));
              }}
            />
          )}

          {activeTab === 'importer' && (
            <KeywordImporter
              sites={sites}
              templates={templates}
              onImportSuccess={handleImportSuccess}
              onNavigateSites={() => navigateToTab('wordpress')}
              onSiteCategoriesUpdated={(siteId, categories) => {
                setSites(prev => prev.map(s => s._id === siteId ? { ...s, categories } : s));
              }}
            />
          )}

          {activeTab === 'templates' && (
            <BlogTemplates
              templates={templates}
              onSaveTemplate={handleSaveTemplate}
              onDeleteTemplate={handleDeleteTemplate}
            />
          )}

          {activeTab === 'wordpress' && (
            <WordPressSettings
              sites={sites}
              settings={settings}
              onAddSite={handleAddSite}
              onTestConnection={handleTestConnection}
              onSyncCategories={handleSyncCategories}
              onDeleteSite={handleDeleteSite}
              onSaveSettings={handleSaveSettings}
            />
          )}
        </div>
      </main>

      {/* Split-Screen Post Preview & Scheduler Drawer / Modal */}
      <PostPreviewModal
        isOpen={Boolean(previewJob)}
        job={previewJob}
        sites={sites}
        onClose={() => setPreviewJob(null)}
        onSave={handleSaveJobLocal}
        onSchedule={handleScheduleJob}
        onUnschedule={handleUnscheduleJob}
        onSiteCategoriesUpdated={(siteId, categories) => {
          setSites(prev => prev.map(s => s._id === siteId ? { ...s, categories } : s));
        }}
      />

      {/* Auto-Drip Bulk Scheduler Modal */}
      <BulkSchedulerModal
        isOpen={isBulkSchedulerOpen}
        onClose={() => setIsBulkSchedulerOpen(false)}
        eligibleJobs={bulkSchedulerJobs}
        onComplete={handleBulkSchedule}
      />

    </div>
  );
}
