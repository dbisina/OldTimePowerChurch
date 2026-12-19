import { authFetch } from "@/lib/queryClient";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  LogOut,
  BookOpen,
  Megaphone,
  Users,
  Settings,
  Plus,
  Edit2,
  Trash2,
  BarChart3,
  Activity,
  Mail,
  Calendar,
  Video,
  Image as ImageIcon,
  Star,
  Pin,
  Clock,
  Download,
  CheckCircle2,
  TrendingUp,
  FileText,
  Upload,
  Loader2,
  Music,
  MessageCircle,
  Eye,
  Heart,
  MoreVertical,
  Check,
  X,
  Play,
  TrendingDown,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Sermon {
  id: string;
  title: string;
  preacher: string;
  serviceDay: string;
  date: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  startSec: number;
  endSec: number;
  excerpt?: string;
  outline?: string;
  featured: boolean;
  scriptures?: string[];
  tags?: string[];
}

interface Announcement {
  id: string;
  title: string;
  type: "graphic" | "non_graphic";
  contentHtml?: string;
  graphicUrl?: string;
  publishedAt: string;
  expiresAt?: string;
  pinned: boolean;
  sendEmail?: boolean;
}

interface Subscriber {
  id: string;
  email: string;
  name: string;
  subscribedAt: string;
  status: "active" | "unsubscribed";
  preferredServiceDay?: string;
}

interface WorshipPrayer {
  id: string;
  title: string;
  category: "worship" | "prayer";
  videoUrl?: string;
  startSec: number;
  endSec?: number;
  lyrics?: string;
  chordChart?: string;
  attachments?: string[];
  createdAt: string;
}

interface Stats {
  totalSermons: number;
  featuredSermons: number;
  totalAnnouncements: number;
  activeAnnouncements: number;
  totalSubscribers: number;
  activeSubscribers: number;
  engagementRate: number;
}

interface AnalyticsData {
  totalViews: number;
  uniqueVisitors: number;
  bounceRate: number;
  avgVisitDuration: number;
  topPages: { pagePath: string; pageType: string; views: number }[];
  viewsByDay: { date: string; views: number }[];
}

interface SermonAnalytics {
  id: string;
  title: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
}

interface Comment {
  id: string;
  sermonId: string;
  authorName: string;
  authorEmail?: string;
  content: string;
  createdAt: string;
  approved: boolean;
}

// Helper to extract YouTube video ID
function extractYouTubeVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

// Helper to format seconds to MM:SS
function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// Helper to parse time string to seconds
function parseTimeToSeconds(timeStr: string): number {
  const parts = timeStr.split(':').map(p => parseInt(p) || 0);
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

export default function AdminDashboardPage() {
  const [, setLocation] = useLocation();
  const [adminUser, setAdminUser] = useState<{ email: string; username: string; role: string } | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  
  // State for content
  const [sermons, setSermons] = useState<Sermon[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [worshipPrayerItems, setWorshipPrayerItems] = useState<WorshipPrayer[]>([]);
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [sermonAnalytics, setSermonAnalytics] = useState<SermonAnalytics[]>([]);
  const [pendingComments, setPendingComments] = useState<Comment[]>([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [activeVisitors, setActiveVisitors] = useState(0);

  // Dialog states
  const [sermonDialogOpen, setSermonDialogOpen] = useState(false);
  const [announcementDialogOpen, setAnnouncementDialogOpen] = useState(false);
  const [worshipPrayerDialogOpen, setWorshipPrayerDialogOpen] = useState(false);
  
  const [editingSermon, setEditingSermon] = useState<Sermon | null>(null);
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);
  const [editingWorshipPrayer, setEditingWorshipPrayer] = useState<WorshipPrayer | null>(null);

  // Form states
  const [sermonForm, setSermonForm] = useState({
    title: "",
    preacher: "",
    serviceDay: "sun",
    date: "",
    videoUrl: "",
    thumbnailUrl: "",
    startTime: "0:00",
    endTime: "",
    excerpt: "",
    outline: "",
    featured: false,
    scriptures: "",
    tags: "",
    type: "video" as "video" | "text",
  });

  const [outlineUploading, setOutlineUploading] = useState(false);
  const [graphicUploading, setGraphicUploading] = useState(false);

  const [announcementForm, setAnnouncementForm] = useState({
    title: "",
    contentHtml: "",
    type: "non_graphic" as "graphic" | "non_graphic",
    publishedAt: new Date().toISOString().split('T')[0],
    expiresAt: "",
    pinned: false,
    graphicUrl: "",
    sendEmail: false,
  });

  const [worshipPrayerForm, setWorshipPrayerForm] = useState({
    title: "",
    category: "worship" as "worship" | "prayer",
    videoUrl: "",
    startTime: "0:00",
    endTime: "",
    lyrics: "",
    chordChart: "",
  });

  const { toast } = useToast();

  // Helper to get auth headers
  const getAuthHeaders = () => {
    const token = localStorage.getItem("adminToken");
    return {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    };
  };

  useEffect(() => {
    const token = localStorage.getItem("adminToken");
    const userStr = localStorage.getItem("adminUser");

    if (!token) {
      setLocation("/login");
      return;
    }

    // Verify token is still valid
    authFetch("/api/auth/verify", {
      headers: { "Authorization": `Bearer ${token}` },
    }).then(res => {
      if (!res.ok) {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminUser");
        setLocation("/login");
        return;
      }
    }).catch(() => {
      // Token verification failed, but continue if we have user data
    });

    if (userStr) {
      try {
        setAdminUser(JSON.parse(userStr));
      } catch {
        setAdminUser(null);
      }
    }
    fetchData();
  }, [setLocation]);

  const fetchData = async () => {
    try {
      const headers = getAuthHeaders();
      const [sermonsRes, announcementsRes, subscribersRes, worshipRes, statsRes] = await Promise.all([
        authFetch("/api/sermons"),
        authFetch("/api/announcements"),
        authFetch("/api/admin/subscribers", { headers }),
        authFetch("/api/worship-prayer"),
        authFetch("/api/admin/stats", { headers }),
      ]);

      if (sermonsRes.ok) {
        const data = await sermonsRes.json();
        setSermons(data);
      }
      if (announcementsRes.ok) {
        const data = await announcementsRes.json();
        setAnnouncements(data);
      }
      if (subscribersRes.ok) {
        const data = await subscribersRes.json();
        setSubscribers(data);
      }
      if (worshipRes.ok) {
        const data = await worshipRes.json();
        setWorshipPrayerItems(data);
      }
      if (statsRes.ok) {
        const data = await statsRes.json();
        setStats(data);
      }
      // Fetch analytics data
      fetchAnalytics();
    } catch (error) {
      toast({ title: "Error", description: "Failed to fetch data", variant: "destructive" });
    }
  };

  const fetchAnalytics = async () => {
    setAnalyticsLoading(true);
    try {
      const headers = getAuthHeaders();
      const [analyticsRes, sermonAnalyticsRes, activeRes] = await Promise.all([
        authFetch("/api/admin/analytics", { headers }),
        authFetch("/api/admin/analytics/sermons", { headers }),
        authFetch("/api/admin/analytics/active", { headers }),
      ]);

      if (analyticsRes.ok) {
        const data = await analyticsRes.json();
        setAnalyticsData(data);
      }
      if (sermonAnalyticsRes.ok) {
        const data = await sermonAnalyticsRes.json();
        setSermonAnalytics(data);
      }
      if (activeRes.ok) {
        const data = await activeRes.json();
        setActiveVisitors(data.active || 0);
      }
      
      // Fetch pending comments
      fetchPendingComments();
    } catch (error) {
      console.error("Failed to fetch analytics:", error);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const fetchPendingComments = async () => {
    try {
      const headers = getAuthHeaders();
      const res = await authFetch("/api/admin/comments/pending", { headers });
      if (res.ok) {
        const data = await res.json();
        setPendingComments(data);
      }
    } catch (error) {
      console.error("Failed to fetch pending comments:", error);
    }
  };

  const handleApproveComment = async (id: string) => {
    try {
      const headers = getAuthHeaders();
      const res = await authFetch(`/api/admin/comments/${id}/approve`, {
        method: "PUT",
        headers
      });
      if (res.ok) {
        toast({ title: "Comment approved" });
        fetchPendingComments();
        // Refresh analytics to updatecounts
        authFetch("/api/admin/analytics/sermons", { headers })
          .then(res => res.json())
          .then(data => setSermonAnalytics(data));
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to approve comment", variant: "destructive" });
    }
  };

  const handleDeleteComment = async (id: string) => {
    if (!confirm("Are you sure you want to delete this comment?")) return;
    
    try {
      const headers = getAuthHeaders();
      const res = await authFetch(`/api/admin/comments/${id}`, {
        method: "DELETE",
        headers
      });
      if (res.ok) {
        toast({ title: "Comment deleted" });
        fetchPendingComments();
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete comment", variant: "destructive" });
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUser");
    toast({ title: "Logged out successfully" });
    setLocation("/");
  };

  // Sermon handlers
  const openAddSermonDialog = () => {
    setEditingSermon(null);
    setSermonForm({
      title: "",
      preacher: "",
      serviceDay: "sun",
      date: "",
      videoUrl: "",
      thumbnailUrl: "",
      startTime: "0:00",
      endTime: "",
      excerpt: "",
      outline: "",
      featured: false,
      scriptures: "",
      tags: "",
      type: "video",
      // @ts-ignore
      sendEmail: true
    });
    setSermonDialogOpen(true);
  };

  // Auto-fetch YouTube metadata
  const fetchYouTubeMetadata = async (url: string) => {
    if (!url) return;
    
    try {
      const response = await authFetch(`/api/youtube/metadata?url=${encodeURIComponent(url)}`);
      if (response.ok) {
        const data = await response.json();
        // Only auto-fill if fields are empty
        setSermonForm(prev => ({
          ...prev,
          title: prev.title || data.title || "",
          preacher: prev.preacher || data.author || "",
          thumbnailUrl: prev.thumbnailUrl || data.thumbnail || "",
        }));
        toast({ title: "Video info loaded", description: data.title });
      }
    } catch (error) {
      // Silently fail - user can still enter manually
    }
  };

  // Handle document upload for sermon outline
  const handleOutlineDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Validate file type
    const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    const isValidType = allowedTypes.includes(file.type) || 
                        file.name.toLowerCase().endsWith('.docx') || 
                        file.name.toLowerCase().endsWith('.pdf');
    
    if (!isValidType) {
      toast({ 
        title: "Invalid file type", 
        description: "Please upload a PDF or DOCX file", 
        variant: "destructive" 
      });
      return;
    }
    
    setOutlineUploading(true);
    
    try {
      const formData = new FormData();
      formData.append('document', file);
      
      const response = await authFetch('/api/extract-document', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to extract document');
      }
      
      const data = await response.json();
      
      setSermonForm(prev => ({
        ...prev,
        outline: data.text,
      }));
      
      toast({ 
        title: "Document processed", 
        description: `Extracted text from ${data.filename}` 
      });
    } catch (error) {
      toast({ 
        title: "Error", 
        description: error instanceof Error ? error.message : "Failed to process document", 
        variant: "destructive" 
      });
    } finally {
      setOutlineUploading(false);
      // Reset file input
      e.target.value = '';
    }
  };

  // Handle image upload for announcement graphic
  const handleGraphicImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast({ 
        title: "Invalid file type", 
        description: "Please upload a JPEG, PNG, GIF, or WebP image", 
        variant: "destructive" 
      });
      return;
    }
    
    // Check file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      toast({ 
        title: "File too large", 
        description: "Please upload an image smaller than 5MB", 
        variant: "destructive" 
      });
      return;
    }
    
    setGraphicUploading(true);
    
    try {
      const formData = new FormData();
      formData.append('image', file);
      
      const response = await authFetch('/api/upload-image', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to upload image');
      }
      
      const data = await response.json();
      
      setAnnouncementForm(prev => ({
        ...prev,
        graphicUrl: data.url,
      }));
      
      toast({ 
        title: "Image uploaded", 
        description: `Successfully uploaded ${data.filename}` 
      });
    } catch (error) {
      toast({ 
        title: "Error", 
        description: error instanceof Error ? error.message : "Failed to upload image", 
        variant: "destructive" 
      });
    } finally {
      setGraphicUploading(false);
      // Reset file input
      e.target.value = '';
    }
  };

  const openEditSermonDialog = (sermon: Sermon) => {
    setEditingSermon(sermon);
    setSermonForm({
      title: sermon.title,
      preacher: sermon.preacher,
      serviceDay: sermon.serviceDay,
      date: new Date(sermon.date).toISOString().split('T')[0],
      videoUrl: sermon.videoUrl || "",
      thumbnailUrl: sermon.thumbnailUrl || "",
      startTime: formatTime(sermon.startSec),
      endTime: formatTime(sermon.endSec || 0),
      excerpt: sermon.excerpt || "",
      outline: sermon.outline || "",
      featured: sermon.featured,
      scriptures: sermon.scriptures?.join(", ") || "",
      tags: sermon.tags?.join(", ") || "",
      type: sermon.videoUrl ? "video" : "text",
    });
    setSermonDialogOpen(true);
  };

  const handleSaveSermon = async () => {
    // Basic validation
    if (!sermonForm.title || !sermonForm.preacher || !sermonForm.date) {
      toast({ title: "Error", description: "Please fill all required fields", variant: "destructive" });
      return;
    }

    // Video validation
    if (sermonForm.type === "video" && !sermonForm.videoUrl) {
      toast({ title: "Error", description: "Video URL is required for video sermons", variant: "destructive" });
      return;
    }

    const payload = {
      title: sermonForm.title,
      preacher: sermonForm.preacher,
      serviceDay: sermonForm.serviceDay,
      date: new Date(sermonForm.date).toISOString(),
      videoUrl: sermonForm.type === "video" ? (sermonForm.videoUrl || null) : null,
      thumbnailUrl: sermonForm.type === "video" ? (sermonForm.thumbnailUrl || null) : null,
      startSec: sermonForm.type === "video" ? parseTimeToSeconds(sermonForm.startTime) : 0,
      endSec: sermonForm.type === "video" && sermonForm.endTime ? parseTimeToSeconds(sermonForm.endTime) : null,
      excerpt: sermonForm.excerpt || null,
      outline: sermonForm.outline || null,
      featured: sermonForm.featured,
      scriptures: sermonForm.scriptures ? sermonForm.scriptures.split(',').map(s => s.trim()) : [],
      tags: sermonForm.tags ? sermonForm.tags.split(',').map(s => s.trim()) : [],
      outlineRichText: null,
      outlineDocUrl: null,
      createdBy: null,
    };

    try {
      const url = editingSermon ? `/api/admin/sermons/${editingSermon.id}` : "/api/admin/sermons";
      const method = editingSermon ? "PUT" : "POST";
      
      const response = await authFetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        toast({ title: "Success", description: `Sermon ${editingSermon ? "updated" : "created"} successfully` });
        setSermonDialogOpen(false);
        setEditingSermon(null);
        fetchData();
      } else {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.error || "Failed to save sermon");
      }
    } catch (error) {
      toast({ title: "Error", description: error instanceof Error ? error.message : "Failed to save sermon", variant: "destructive" });
    }
  };

  const handleDeleteSermon = async (id: string) => {
    if (!confirm("Are you sure you want to delete this sermon?")) return;

    try {
      const response = await authFetch(`/api/admin/sermons/${id}`, { method: "DELETE" });
      if (response.ok) {
        toast({ title: "Sermon deleted successfully" });
        fetchData();
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete sermon", variant: "destructive" });
    }
  };

  // Announcement handlers
  const openAddAnnouncementDialog = () => {
    setEditingAnnouncement(null);
    setAnnouncementForm({
      title: "",
      contentHtml: "",
      type: "non_graphic",
      publishedAt: new Date().toISOString().split('T')[0],
      expiresAt: "",
      pinned: false,
      graphicUrl: "",
      sendEmail: false,
    });
    setAnnouncementDialogOpen(true);
  };

  const openEditAnnouncementDialog = (announcement: Announcement) => {
    setEditingAnnouncement(announcement);
    setAnnouncementForm({
      title: announcement.title,
      contentHtml: announcement.contentHtml || "",
      type: announcement.type,
      publishedAt: new Date(announcement.publishedAt).toISOString().split('T')[0],
      expiresAt: announcement.expiresAt ? new Date(announcement.expiresAt).toISOString().split('T')[0] : "",
      pinned: announcement.pinned,
      graphicUrl: announcement.graphicUrl || "",
      sendEmail: false,
    });
    setAnnouncementDialogOpen(true);
  };

  const handleSaveAnnouncement = async () => {
    if (!announcementForm.title || !announcementForm.publishedAt) {
      toast({ title: "Error", description: "Please fill all required fields", variant: "destructive" });
      return;
    }

    const payload = {
      title: announcementForm.title,
      type: announcementForm.type,
      contentHtml: announcementForm.contentHtml || null,
      graphicUrl: announcementForm.graphicUrl || null,
      publishedAt: new Date(announcementForm.publishedAt).toISOString(),
      expiresAt: announcementForm.expiresAt ? new Date(announcementForm.expiresAt).toISOString() : null,
      pinned: announcementForm.pinned,
      sendEmail: announcementForm.sendEmail,
    };

    try {
      const url = editingAnnouncement ? `/api/admin/announcements/${editingAnnouncement.id}` : "/api/admin/announcements";
      const method = editingAnnouncement ? "PUT" : "POST";
      
      const response = await authFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        toast({ title: "Success", description: `Announcement ${editingAnnouncement ? "updated" : "created"} successfully` });
        setAnnouncementDialogOpen(false);
        fetchData();
      } else {
        throw new Error("Failed to save announcement");
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to save announcement", variant: "destructive" });
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!confirm("Are you sure you want to delete this announcement?")) return;

    try {
      const response = await authFetch(`/api/admin/announcements/${id}`, { method: "DELETE" });
      if (response.ok) {
        toast({ title: "Announcement deleted successfully" });
        fetchData();
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete announcement", variant: "destructive" });
    }
  };

  // Worship/Prayer handlers
  const openAddWorshipPrayerDialog = () => {
    setEditingWorshipPrayer(null);
    setWorshipPrayerForm({
      title: "",
      category: "worship",
      videoUrl: "",
      startTime: "0:00",
      endTime: "",
      lyrics: "",
      chordChart: "",
    });
    setWorshipPrayerDialogOpen(true);
  };

  const openEditWorshipPrayerDialog = (item: WorshipPrayer) => {
    setEditingWorshipPrayer(item);
    setWorshipPrayerForm({
      title: item.title,
      category: item.category,
      videoUrl: item.videoUrl || "",
      startTime: formatTime(item.startSec),
      endTime: formatTime(item.endSec || 0),
      lyrics: item.lyrics || "",
      chordChart: item.chordChart || "",
    });
    setWorshipPrayerDialogOpen(true);
  };

  const handleSaveWorshipPrayer = async () => {
    if (!worshipPrayerForm.title || !worshipPrayerForm.category) {
      toast({ title: "Error", description: "Please fill all required fields", variant: "destructive" });
      return;
    }

    const payload = {
      title: worshipPrayerForm.title,
      category: worshipPrayerForm.category,
      videoUrl: worshipPrayerForm.videoUrl || null,
      startSec: parseTimeToSeconds(worshipPrayerForm.startTime),
      endSec: worshipPrayerForm.endTime ? parseTimeToSeconds(worshipPrayerForm.endTime) : null,
      lyrics: worshipPrayerForm.lyrics || null,
      chordChart: worshipPrayerForm.chordChart || null,
      attachments: [],
    };

    try {
      const url = editingWorshipPrayer ? `/api/admin/worship-prayer/${editingWorshipPrayer.id}` : "/api/admin/worship-prayer";
      const method = editingWorshipPrayer ? "PUT" : "POST";
      
      const response = await authFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        toast({ title: "Success", description: `Item ${editingWorshipPrayer ? "updated" : "created"} successfully` });
        setWorshipPrayerDialogOpen(false);
        fetchData();
      } else {
        throw new Error("Failed to save item");
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to save item", variant: "destructive" });
    }
  };

  const handleDeleteWorshipPrayer = async (id: string) => {
    if (!confirm("Are you sure you want to delete this item?")) return;

    try {
      const response = await authFetch(`/api/admin/worship-prayer/${id}`, { method: "DELETE" });
      if (response.ok) {
        toast({ title: "Item deleted successfully" });
        fetchData();
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete item", variant: "destructive" });
    }
  };

  const handleExportSubscribers = () => {
    const csv = [
      ["Name", "Email", "Status", "Preferred Service Day", "Subscribed At"],
      ...subscribers.map(s => [
        s.name,
        s.email,
        s.status,
        s.preferredServiceDay || "",
        new Date(s.subscribedAt).toLocaleDateString(),
      ])
    ].map(row => row.join(",")).join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `subscribers-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="min-h-screen pt-14 xs:pt-[60px] md:pt-[68px] pb-12 bg-background">
      <div className="max-w-7xl 3xl:max-w-[1800px] mx-auto px-3 xs:px-4 sm:px-5 lg:px-8 3xl:px-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-10">
          <div>
            <h1 className="font-serif font-bold tracking-tight text-gold-gradient text-3xl xs:text-4xl sm:text-5xl 3xl:text-6xl mb-2">
              Admin Dashboard
            </h1>
            <p className="text-muted-foreground text-sm xs:text-base sm:text-lg">Welcome back, {adminUser?.username || adminUser?.email || 'Admin'}</p>
          </div>
          <Button
            onClick={handleLogout}
            variant="outline"
            className="border-border/50 hover:bg-destructive/10 hover:border-destructive/40 hover:text-destructive transition-all text-xs xs:text-sm rounded-xl"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-3 xs:gap-4 sm:gap-5 lg:gap-6 mb-8 xs:mb-10">
          <Card className="relative overflow-hidden rounded-2xl bg-[#050505] border border-white/10 hover:border-white/20 transition-all duration-300">
            <CardHeader className="pb-3 relative">
              <CardTitle className="text-xs xs:text-sm font-medium text-muted-foreground flex items-center justify-between">
                <span>Total Sermons</span>
                <div className="p-2 rounded-full bg-primary/20">
                  <BookOpen className="h-5 w-5 text-primary" />
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="relative">
              <div className="text-3xl xs:text-4xl font-bold text-primary">
                {stats?.totalSermons || 0}
              </div>
              <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                <Star className="h-3 w-3" />
                {stats?.featuredSermons || 0} featured
              </p>
            </CardContent>
          </Card>

          <Card className="relative overflow-hidden rounded-2xl bg-card border border-card-border shadow-md hover:shadow-lg transition-all duration-300">
            <CardHeader className="pb-3 relative">
              <CardTitle className="text-xs xs:text-sm font-medium text-muted-foreground flex items-center justify-between">
                <span>Announcements</span>
                <div className="p-2 rounded-full bg-secondary/20">
                  <Megaphone className="h-5 w-5 text-secondary-foreground dark:text-secondary" />
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="relative">
              <div className="text-3xl xs:text-4xl font-bold text-secondary-foreground dark:text-secondary">
                {stats?.totalAnnouncements || 0}
              </div>
              <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" />
                {stats?.activeAnnouncements || 0} active
              </p>
            </CardContent>
          </Card>

          <Card className="relative overflow-hidden rounded-2xl bg-[#050505] border border-emerald-500/20 hover:border-emerald-500/40 transition-all duration-300">
            <CardHeader className="pb-3 relative">
              <CardTitle className="text-xs xs:text-sm font-medium text-muted-foreground flex items-center justify-between">
                <span>Subscribers</span>
                <div className="p-2 rounded-full bg-emerald-500/20">
                  <Mail className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="relative">
              <div className="text-3xl xs:text-4xl font-bold text-emerald-600 dark:text-emerald-400">
                {stats?.totalSubscribers || 0}
              </div>
              <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                <TrendingUp className="h-3 w-3" />
                {stats?.activeSubscribers || 0} active
              </p>
            </CardContent>
          </Card>

          <Card className="relative overflow-hidden rounded-2xl bg-[#050505] border border-cyan-500/20 hover:border-cyan-500/40 transition-all duration-300">
            <CardHeader className="pb-3 relative">
              <CardTitle className="text-xs xs:text-sm font-medium text-muted-foreground flex items-center justify-between">
                <span>Analytics</span>
                <div className="p-2 rounded-full bg-cyan-500/20">
                  <BarChart3 className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="relative">
              <div className="text-3xl xs:text-4xl font-bold text-cyan-600 dark:text-cyan-400">
                {((stats?.activeSubscribers || 0) / Math.max(stats?.totalSubscribers || 1, 1) * 100).toFixed(0)}%
              </div>
              <p className="text-xs text-muted-foreground mt-2">Engagement rate</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="sermons" className="w-full">
          <TabsList className="w-full bg-muted/40 border border-border/50 backdrop-blur-sm p-1 xs:p-1.5 mb-6 xs:mb-8 grid grid-cols-4 xs:grid-cols-4 sm:grid-cols-7 gap-0.5 xs:gap-1 rounded-xl">
            <TabsTrigger
              value="sermons"
              className="flex items-center justify-center gap-1 xs:gap-2 text-[10px] xs:text-xs sm:text-sm data-[state=active]:bg-white data-[state=active]:text-black rounded-lg transition-all duration-200"
            >
              <BookOpen className="h-4 w-4" />
              <span>Sermons</span>
            </TabsTrigger>
            <TabsTrigger
              value="announcements"
              className="flex items-center justify-center gap-1 xs:gap-2 text-[10px] xs:text-xs sm:text-sm data-[state=active]:bg-white data-[state=active]:text-black rounded-lg transition-all duration-200"
            >
              <Megaphone className="h-4 w-4" />
              <span>Announcements</span>
            </TabsTrigger>
            <TabsTrigger
              value="subscribers"
              className="flex items-center justify-center gap-1 xs:gap-2 text-[10px] xs:text-xs sm:text-sm data-[state=active]:bg-white data-[state=active]:text-black rounded-lg transition-all duration-200"
            >
              <Mail className="h-4 w-4" />
              <span>Newsletter</span>
            </TabsTrigger>
            <TabsTrigger
              value="worship-prayer"
              className="flex items-center justify-center gap-1 xs:gap-2 text-[10px] xs:text-xs sm:text-sm data-[state=active]:bg-white data-[state=active]:text-black rounded-lg transition-all duration-200"
            >
              <Music className="h-4 w-4" />
              <span>Worship & Prayer</span>
            </TabsTrigger>
            <TabsTrigger
              value="analytics"
              className="flex items-center justify-center gap-1 xs:gap-2 text-[10px] xs:text-xs sm:text-sm data-[state=active]:bg-white data-[state=active]:text-black rounded-lg transition-all duration-200"
            >
              <BarChart3 className="h-4 w-4" />
              <span>Analytics</span>
            </TabsTrigger>
            <TabsTrigger
              value="comments"
              className="flex items-center justify-center gap-1 xs:gap-2 text-[10px] xs:text-xs sm:text-sm data-[state=active]:bg-white data-[state=active]:text-black rounded-lg transition-all duration-200"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Comments</span>
              {pendingComments.length > 0 && (
                <span className="bg-destructive text-destructive-foreground text-[10px] px-1.5 py-0.5 rounded-full ml-1">
                  {pendingComments.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="settings"
              className="flex items-center justify-center gap-1 xs:gap-2 text-[10px] xs:text-xs sm:text-sm data-[state=active]:bg-white data-[state=active]:text-black rounded-lg transition-all duration-200"
            >
              <Settings className="h-4 w-4" />
              <span>Settings</span>
            </TabsTrigger>
          </TabsList>

          {/* Sermons Tab */}
          <TabsContent value="sermons" className="mt-0 space-y-6">
            <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
              <div>
                <h2 className="font-serif text-2xl xs:text-3xl font-bold tracking-tight">Sermon Management</h2>
                <p className="text-muted-foreground mt-1">Create and manage sermon content with video time-ranges</p>
              </div>
              <Dialog open={sermonDialogOpen} onOpenChange={setSermonDialogOpen}>
                <DialogTrigger asChild>
                  <Button
                    className="bg-[#FDFBF7] text-[#050505] hover:bg-[#F3F0E6] h-10 rounded-lg font-medium text-sm transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:scale-[1.02] active:scale-[0.98]"
                    onClick={openAddSermonDialog}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Sermon
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-[calc(100vw-16px)] xs:max-w-lg sm:max-w-2xl lg:max-w-3xl max-h-[90dvh] overflow-y-auto rounded-2xl border-border/50 shadow-2xl">
                  <DialogHeader>
                    <DialogTitle className="text-2xl text-foreground">
                      {editingSermon ? "Edit Sermon" : "Add New Sermon"}
                    </DialogTitle>
                    <DialogDescription>
                      {editingSermon ? "Update sermon details and video time-range" : "Create a new sermon entry with YouTube time-range"}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-5">
                    <div>
                      <Label className="mb-2 block">Title *</Label>
                      <Input
                        value={sermonForm.title}
                        onChange={(e) => setSermonForm({ ...sermonForm, title: e.target.value })}
                        placeholder="The Power of Persistent Prayer"
                        className="rounded-xl border-border/60 focus:border-primary/50"
                      />
                    </div>

                    {/* Sermon Type Selection */}
                    <div className="space-y-3">
                      <Label className="text-foreground mb-2 block">Sermon Type</Label>
                      <div className="grid grid-cols-2 gap-4">
                        <button
                          type="button"
                          onClick={() => setSermonForm({ ...sermonForm, type: "video" })}
                          className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-3 ${
                            sermonForm.type === "video"
                              ? "border-primary bg-primary/10 shadow-lg"
                              : "border-border hover:border-primary/50 bg-background/50"
                          }`}
                        >
                          <div className={`p-3 rounded-full ${sermonForm.type === "video" ? "bg-primary/20" : "bg-muted"}`}>
                            <Video className={`h-6 w-6 ${sermonForm.type === "video" ? "text-primary" : "text-muted-foreground"}`} />
                          </div>
                          <div className="text-center">
                            <p className={`font-medium ${sermonForm.type === "video" ? "text-primary" : "text-foreground"}`}>Video Sermon</p>
                            <p className="text-xs text-muted-foreground mt-1">YouTube video with optional outline</p>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSermonForm({ ...sermonForm, type: "text" })}
                          className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-3 ${
                            sermonForm.type === "text"
                              ? "border-primary bg-primary/10 shadow-lg"
                              : "border-border hover:border-primary/50 bg-background/50"
                          }`}
                        >
                          <div className={`p-3 rounded-full ${sermonForm.type === "text" ? "bg-primary/20" : "bg-muted"}`}>
                            <FileText className={`h-6 w-6 ${sermonForm.type === "text" ? "text-primary" : "text-muted-foreground"}`} />
                          </div>
                          <div className="text-center">
                            <p className={`font-medium ${sermonForm.type === "text" ? "text-primary" : "text-foreground"}`}>Text / Outline</p>
                            <p className="text-xs text-muted-foreground mt-1">Written sermon or outline only</p>
                          </div>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="mb-2 block">Preacher *</Label>
                        <Input
                          value={sermonForm.preacher}
                          onChange={(e) => setSermonForm({ ...sermonForm, preacher: e.target.value })}
                          placeholder="Pastor John"
                          className="rounded-xl border-border/60 focus:border-primary/50"
                        />
                      </div>
                      <div>
                        <Label className="mb-2 block">Service Day *</Label>
                        <Select value={sermonForm.serviceDay} onValueChange={(value) => setSermonForm({ ...sermonForm, serviceDay: value })}>
                          <SelectTrigger className="rounded-xl border-border/60 focus:border-primary/50">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="sun">Sunday - Saviour's Exaltation</SelectItem>
                            <SelectItem value="tue">Tuesday - Scripture Expository</SelectItem>
                            <SelectItem value="fri">Friday - Spirit Empowerment</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div>
                      <Label className="mb-2 block">Date *</Label>
                      <Input
                        type="date"
                        value={sermonForm.date}
                        onChange={(e) => setSermonForm({ ...sermonForm, date: e.target.value })}
                        className="rounded-xl border-border/60 focus:border-primary/50"
                      />
                    </div>

                    {sermonForm.type === "video" && (
                      <>
                        <div>
                          <Label className="mb-2 flex items-center gap-2">
                            <Video className="h-4 w-4" />
                            YouTube URL *
                          </Label>
                          <Input
                            value={sermonForm.videoUrl}
                            onChange={(e) => setSermonForm({ ...sermonForm, videoUrl: e.target.value })}
                            onBlur={(e) => fetchYouTubeMetadata(e.target.value)}
                            placeholder="https://www.youtube.com/watch?v=..."
                            className="rounded-xl border-border/60 focus:border-primary/50"
                          />
                          <p className="text-muted-foreground text-xs mt-1">Paste a YouTube URL and we'll auto-fill the title</p>
                        </div>

                        {/* Video Preview */}
                        {sermonForm.videoUrl && extractYouTubeVideoId(sermonForm.videoUrl) && (
                          <div className="rounded-xl overflow-hidden border-2 border-border shadow-lg">
                            <iframe
                              width="100%"
                              height="320"
                              src={`https://www.youtube.com/embed/${extractYouTubeVideoId(sermonForm.videoUrl)}?start=${parseTimeToSeconds(sermonForm.startTime)}${sermonForm.endTime ? `&end=${parseTimeToSeconds(sermonForm.endTime)}` : ''}`}
                              title="YouTube video preview"
                              frameBorder="0"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                            />
                            <div className="bg-muted p-3 text-sm text-muted-foreground">
                              <Clock className="h-4 w-4 inline mr-2" />
                              Preview shows video from {sermonForm.startTime} {sermonForm.endTime && `to ${sermonForm.endTime}`}
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label className="mb-2 block">Start Time (MM:SS) *</Label>
                            <Input
                              value={sermonForm.startTime}
                              onChange={(e) => setSermonForm({ ...sermonForm, startTime: e.target.value })}
                              placeholder="0:00"
                              className="rounded-xl border-border/60 focus:border-primary/50"
                            />
                          </div>
                          <div>
                            <Label className="mb-2 block">End Time (MM:SS)</Label>
                            <Input
                              value={sermonForm.endTime}
                              onChange={(e) => setSermonForm({ ...sermonForm, endTime: e.target.value })}
                              placeholder="45:30"
                              className="rounded-xl border-border/60 focus:border-primary/50"
                            />
                          </div>
                        </div>
                      </>
                    )}

                    <div>
                      <Label className="mb-2 block">Excerpt</Label>
                      <Textarea
                        value={sermonForm.excerpt}
                        onChange={(e) => setSermonForm({ ...sermonForm, excerpt: e.target.value })}
                        placeholder="Brief description of the sermon..."
                        className="min-h-[80px] rounded-xl border-border/60 focus:border-primary/50"
                      />
                    </div>

                    {/* Sermon Outline Section */}
                    <div className="space-y-3">
                      <Label className="mb-2 flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        Sermon Outline
                      </Label>
                      
                      {/* Document Upload */}
                      <div className="flex items-center gap-3">
                        <div className="relative flex-1">
                          <input
                            id="outline-upload"
                            type="file"
                            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                            onChange={handleOutlineDocumentUpload}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                            disabled={outlineUploading}
                            aria-label="Upload sermon outline document"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            className="w-full justify-start gap-2"
                            disabled={outlineUploading}
                          >
                            {outlineUploading ? (
                              <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Extracting text...
                              </>
                            ) : (
                              <>
                                <Upload className="h-4 w-4" />
                                Upload DOCX or PDF
                              </>
                            )}
                          </Button>
                        </div>
                        {sermonForm.outline && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setSermonForm({ ...sermonForm, outline: "" })}
                            className="text-destructive hover:text-destructive"
                          >
                            Clear
                          </Button>
                        )}
                      </div>
                      
                      {/* Send Email Checkbox */}
                      {!editingSermon && (
                        <div className="flex items-center space-x-2 bg-muted/20 p-4 rounded-lg border border-border">
                          <Checkbox 
                            id="sendEmail" 
                            // @ts-ignore
                            checked={sermonForm.sendEmail}
                            // @ts-ignore
                            onCheckedChange={(checked) => setSermonForm({...sermonForm, sendEmail: !!checked})}
                          />
                          <Label htmlFor="sendEmail" className="font-medium cursor-pointer">
                            Send email notification to subscribers
                          </Label>
                        </div>
                      )}


                      <p className="text-xs text-muted-foreground mt-4">
                        Upload a document to automatically extract the outline text. Only PDF and DOCX files are supported.
                      </p>
                      
                      {/* Outline Text Editor */}
                      <Textarea
                        value={sermonForm.outline}
                        onChange={(e) => setSermonForm({ ...sermonForm, outline: e.target.value })}
                        placeholder="Sermon outline will appear here after uploading a document, or type/paste directly..."
                        className="min-h-[200px] font-mono text-sm rounded-xl border-border/60 focus:border-primary/50"
                      />
                      
                      {/* Preview */}
                      {sermonForm.outline && (
                        <div className="rounded-lg border border-border p-4 bg-muted/30">
                          <p className="text-xs font-medium text-muted-foreground mb-2">Preview ({sermonForm.outline.length} characters)</p>
                          <div className="text-sm max-h-[150px] overflow-y-auto whitespace-pre-wrap">
                            {sermonForm.outline.slice(0, 500)}
                            {sermonForm.outline.length > 500 && "..."}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="mb-2 block">Scriptures (comma-separated)</Label>
                        <Input
                          value={sermonForm.scriptures}
                          onChange={(e) => setSermonForm({ ...sermonForm, scriptures: e.target.value })}
                          placeholder="John 3:16, Romans 8:28"
                          className="rounded-xl border-border/60 focus:border-primary/50"
                        />
                      </div>
                      <div>
                        <Label className="mb-2 block">Tags (comma-separated)</Label>
                        <Input
                          value={sermonForm.tags}
                          onChange={(e) => setSermonForm({ ...sermonForm, tags: e.target.value })}
                          placeholder="prayer, faith, revival"
                          className="rounded-xl border-border/60 focus:border-primary/50"
                        />
                      </div>
                    </div>

                    <div className="flex items-center space-x-3 p-4 rounded-lg bg-primary/10 border border-border">
                      <Switch
                        id="featured"
                        checked={sermonForm.featured}
                        onCheckedChange={(checked) => setSermonForm({ ...sermonForm, featured: checked })}
                      />
                      <Label htmlFor="featured" className="cursor-pointer flex items-center gap-2">
                        <Star className="h-4 w-4" />
                        Mark as Featured Sermon
                      </Label>
                    </div>

                    <div className="flex gap-3 pt-4">
                      <Button
                        onClick={handleSaveSermon}
                        className="flex-1 bg-[#FDFBF7] text-[#050505] hover:bg-[#F3F0E6] h-10 rounded-lg font-medium text-sm transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:scale-[1.02] active:scale-[0.98]"
                      >
                        {editingSermon ? "Update" : "Create"} Sermon
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setSermonDialogOpen(false)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <div className="rounded-2xl border border-border/50 overflow-hidden">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Title</TableHead>
                      <TableHead>Preacher</TableHead>
                      <TableHead>Service Day</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Time Range</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sermons.map((sermon) => (
                      <TableRow key={sermon.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            {sermon.featured && <Star className="h-4 w-4 text-primary fill-primary" />}
                            {sermon.title}
                          </div>
                        </TableCell>
                        <TableCell>{sermon.preacher}</TableCell>
                        <TableCell>
                          <span className="text-xs px-2 py-1 rounded-full bg-primary/20 text-primary">
                            {sermon.serviceDay === 'sun' ? 'Sun' : sermon.serviceDay === 'tue' ? 'Tue' : 'Fri'}
                          </span>
                        </TableCell>
                        <TableCell>{new Date(sermon.date).toLocaleDateString()}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatTime(sermon.startSec)} - {sermon.endSec ? formatTime(sermon.endSec) : '∞'}
                        </TableCell>
                        <TableCell>
                          <a
                            href={sermon.videoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline text-sm flex items-center gap-1"
                          >
                            <Video className="h-3 w-3" />
                            Watch
                          </a>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              size="icon"
                              className="p-2 rounded-lg hover:bg-primary/10 hover:text-primary transition-colors text-muted-foreground"
                              onClick={() => openEditSermonDialog(sermon)}
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              className="p-2 rounded-lg hover:bg-destructive/10 hover:text-destructive transition-colors text-muted-foreground"
                              onClick={() => handleDeleteSermon(sermon.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </TabsContent>

          {/* Announcements Tab */}
          <TabsContent value="announcements" className="mt-0 space-y-6">
            <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
              <div>
                <h2 className="font-serif text-2xl xs:text-3xl font-bold tracking-tight">Announcement Management</h2>
                <p className="text-muted-foreground mt-1">Create graphic or text-only announcements</p>
              </div>
              <Dialog open={announcementDialogOpen} onOpenChange={setAnnouncementDialogOpen}>
                <DialogTrigger asChild>
                  <Button
                    className="bg-[#FDFBF7] text-[#050505] hover:bg-[#F3F0E6] h-10 rounded-lg font-medium text-sm transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:scale-[1.02] active:scale-[0.98]"
                    onClick={openAddAnnouncementDialog}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    New Announcement
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-[calc(100vw-16px)] xs:max-w-lg sm:max-w-2xl lg:max-w-3xl max-h-[90dvh] overflow-y-auto rounded-2xl border-border/50 shadow-2xl">
                  <DialogHeader>
                    <DialogTitle className="text-2xl text-foreground">
                      {editingAnnouncement ? "Edit Announcement" : "Create New Announcement"}
                    </DialogTitle>
                    <DialogDescription className="text-muted-foreground">
                      {editingAnnouncement ? "Update announcement details" : "Create a new church announcement"}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-5">
                    <div>
                      <Label className="text-foreground mb-2 block">Title *</Label>
                      <Input
                        value={announcementForm.title}
                        onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })}
                        placeholder="Holiday Service Schedule"
                        className="bg-background/50 border-border/60 focus:border-primary/50 text-foreground placeholder:text-muted-foreground rounded-xl"
                      />
                    </div>

                    {/* Announcement Type Selection */}
                    <div className="space-y-3">
                      <Label className="text-foreground mb-2 block">Announcement Type *</Label>
                      <div className="grid grid-cols-2 gap-4">
                        <button
                          type="button"
                          onClick={() => setAnnouncementForm({ ...announcementForm, type: "non_graphic", graphicUrl: "" })}
                          className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-3 ${
                            announcementForm.type === "non_graphic"
                              ? "border-primary bg-primary/10 shadow-lg"
                              : "border-border hover:border-primary/50 bg-background/50"
                          }`}
                        >
                          <div className={`p-3 rounded-full ${announcementForm.type === "non_graphic" ? "bg-primary/20" : "bg-muted"}`}>
                            <FileText className={`h-6 w-6 ${announcementForm.type === "non_graphic" ? "text-primary" : "text-muted-foreground"}`} />
                          </div>
                          <div className="text-center">
                            <p className={`font-medium ${announcementForm.type === "non_graphic" ? "text-primary" : "text-foreground"}`}>Text Only</p>
                            <p className="text-xs text-muted-foreground mt-1">Simple text announcement</p>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setAnnouncementForm({ ...announcementForm, type: "graphic" })}
                          className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-3 ${
                            announcementForm.type === "graphic"
                              ? "border-primary bg-primary/10 shadow-lg"
                              : "border-border hover:border-primary/50 bg-background/50"
                          }`}
                        >
                          <div className={`p-3 rounded-full ${announcementForm.type === "graphic" ? "bg-primary/20" : "bg-muted"}`}>
                            <ImageIcon className={`h-6 w-6 ${announcementForm.type === "graphic" ? "text-primary" : "text-muted-foreground"}`} />
                          </div>
                          <div className="text-center">
                            <p className={`font-medium ${announcementForm.type === "graphic" ? "text-primary" : "text-foreground"}`}>With Graphic</p>
                            <p className="text-xs text-muted-foreground mt-1">Includes an image/flyer</p>
                          </div>
                        </button>
                      </div>
                    </div>

                    {/* Graphic Image - Only shown for graphic type */}
                    {announcementForm.type === "graphic" && (
                      <div className="space-y-4 p-4 rounded-xl bg-primary/5 border border-primary/20">
                        <Label className="text-foreground flex items-center gap-2">
                          <ImageIcon className="h-4 w-4" />
                          Graphic Image *
                        </Label>
                        
                        {/* Upload from Computer */}
                        <div className="space-y-2">
                          <p className="text-sm font-medium text-foreground">Upload from Computer</p>
                          <div className="flex items-center gap-3">
                            <div className="relative flex-1">
                              <input
                                id="graphic-upload"
                                type="file"
                                accept="image/jpeg,image/png,image/gif,image/webp"
                                onChange={handleGraphicImageUpload}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                disabled={graphicUploading}
                                aria-label="Upload announcement graphic"
                              />
                              <Button
                                type="button"
                                variant="outline"
                                className="w-full justify-start gap-2"
                                disabled={graphicUploading}
                              >
                                {graphicUploading ? (
                                  <>
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Uploading...
                                  </>
                                ) : (
                                  <>
                                    <Upload className="h-4 w-4" />
                                    Choose Image (JPEG, PNG, GIF, WebP)
                                  </>
                                )}
                              </Button>
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground">Max file size: 5MB. Recommended: 16:9 or 1:1 aspect ratio.</p>
                        </div>

                        {/* Divider */}
                        <div className="relative">
                          <div className="absolute inset-0 flex items-center">
                            <span className="w-full border-t border-border" />
                          </div>
                          <div className="relative flex justify-center text-xs uppercase">
                            <span className="bg-primary/5 px-2 text-muted-foreground">or</span>
                          </div>
                        </div>

                        {/* Paste URL */}
                        <div className="space-y-2">
                          <p className="text-sm font-medium text-foreground">Paste Image URL</p>
                          <Input
                            value={announcementForm.graphicUrl}
                            onChange={(e) => setAnnouncementForm({ ...announcementForm, graphicUrl: e.target.value })}
                            placeholder="https://example.com/image.jpg"
                            className="bg-background/50 border-border/60 focus:border-primary/50 text-foreground placeholder:text-muted-foreground rounded-xl"
                          />
                        </div>

                        {/* Preview */}
                        {announcementForm.graphicUrl && (
                          <div className="rounded-xl overflow-hidden border-2 border-border shadow-lg mt-3">
                            <img
                              src={announcementForm.graphicUrl}
                              alt="Announcement preview"
                              className="w-full max-h-[300px] object-contain bg-black/50"
                              onError={(e) => {
                                e.currentTarget.src = "https://placehold.co/600x400/1a1525/efc64e?text=Invalid+Image";
                              }}
                            />
                            <div className="bg-muted p-2 flex items-center justify-between">
                              <span className="text-xs text-muted-foreground flex items-center gap-2">
                                <ImageIcon className="h-3 w-3" />
                                Graphic preview
                              </span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setAnnouncementForm({ ...announcementForm, graphicUrl: "" })}
                                className="h-6 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                              >
                                Remove
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    <div>
                      <Label className="text-foreground mb-2 block">
                        {announcementForm.type === "graphic" ? "Caption / Description (optional)" : "Content *"}
                      </Label>
                      <Textarea
                        value={announcementForm.contentHtml}
                        onChange={(e) => setAnnouncementForm({ ...announcementForm, contentHtml: e.target.value })}
                        placeholder="Announcement content..."
                        className="bg-background/50 border-border/60 focus:border-primary/50 text-foreground placeholder:text-muted-foreground min-h-[120px] rounded-xl"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-foreground mb-2 block">Published Date *</Label>
                        <Input
                          type="date"
                          value={announcementForm.publishedAt}
                          onChange={(e) => setAnnouncementForm({ ...announcementForm, publishedAt: e.target.value })}
                          className="bg-background/50 border-border/60 focus:border-primary/50 text-foreground rounded-xl"
                        />
                      </div>
                      <div>
                        <Label className="text-foreground mb-2 block">Expires Date (optional)</Label>
                        <Input
                          type="date"
                          value={announcementForm.expiresAt}
                          onChange={(e) => setAnnouncementForm({ ...announcementForm, expiresAt: e.target.value })}
                          className="bg-background/50 border-border/60 focus:border-primary/50 text-foreground rounded-xl"
                        />
                      </div>
                    </div>

                    <div className="flex items-center space-x-3 p-4 rounded-lg bg-primary/10 border border-border">
                      <Switch
                        id="pinned"
                        checked={announcementForm.pinned}
                        onCheckedChange={(checked) => setAnnouncementForm({ ...announcementForm, pinned: checked })}
                        className="data-[state=checked]:bg-primary"
                      />
                      <Label htmlFor="pinned" className="text-foreground cursor-pointer flex items-center gap-2">
                        <Pin className="h-4 w-4" />
                        Pin to Top of Announcements
                      </Label>
                    </div>

                    <div className="flex gap-3 pt-4">
                      <Button
                        onClick={handleSaveAnnouncement}
                        className="flex-1 bg-[#FDFBF7] text-[#050505] hover:bg-[#F3F0E6] h-10 rounded-lg font-medium text-sm transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:scale-[1.02] active:scale-[0.98]"
                      >
                        {editingAnnouncement ? "Update" : "Create"} Announcement
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setAnnouncementDialogOpen(false)}
                        className="border-border hover:bg-accent"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {announcements.map((announcement) => (
                <Card
                  key={announcement.id}
                  className="bg-card/20 backdrop-blur-xl border-border hover:border-primary/50 transition-all shadow-lg hover:shadow-primary/10 flex flex-col overflow-hidden"
                >
                  {announcement.type === "graphic" && announcement.graphicUrl && (
                    <div className="w-full aspect-video overflow-hidden">
                      <img
                        src={announcement.graphicUrl}
                        alt={announcement.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <CardHeader className={announcement.type === "non_graphic" ? "pb-2" : ""}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          {announcement.pinned && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[#efc64e]/20 text-[#b5621b]">
                              <Pin className="h-3 w-3 mr-1" />
                              Pinned
                            </span>
                          )}
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                            announcement.type === "graphic" 
                              ? "bg-blue-500/20 text-blue-400" 
                              : "bg-muted text-muted-foreground"
                          }`}>
                            {announcement.type === "graphic" ? (
                              <><ImageIcon className="h-3 w-3 mr-1" /> Graphic</>
                            ) : (
                              <><FileText className="h-3 w-3 mr-1" /> Text</>
                            )}
                          </span>
                        </div>
                        <CardTitle className="text-lg text-foreground">
                          {announcement.title}
                        </CardTitle>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 flex flex-col">
                    {announcement.contentHtml && (
                      <p className="text-sm text-muted-foreground mb-4 line-clamp-3 flex-1">
                        {announcement.contentHtml.replace(/<[^>]*>/g, '')}
                      </p>
                    )}
                    <div className="space-y-2 mb-4">
                      <p className="text-xs text-muted-foreground flex items-center gap-2">
                        <Calendar className="h-3 w-3" />
                        Published: {new Date(announcement.publishedAt).toLocaleDateString()}
                      </p>
                      {announcement.expiresAt && (
                        <p className="text-xs text-muted-foreground flex items-center gap-2">
                          <Clock className="h-3 w-3" />
                          Expires: {new Date(announcement.expiresAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 border-border hover:bg-primary/20 hover:text-primary"
                        onClick={() => openEditAnnouncementDialog(announcement)}
                      >
                        <Edit2 className="h-3 w-3 mr-1" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 border-border hover:bg-destructive/20 hover:text-destructive hover:border-destructive"
                        onClick={() => handleDeleteAnnouncement(announcement.id)}
                      >
                        <Trash2 className="h-3 w-3 mr-1" />
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Newsletter Subscribers Tab */}
          <TabsContent value="subscribers" className="mt-0 space-y-6">
            <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
              <div>
                <h2 className="font-serif text-2xl xs:text-3xl font-bold tracking-tight">Newsletter Subscribers</h2>
                <p className="text-muted-foreground mt-1">Manage your mailing list</p>
              </div>
              <Button
                onClick={handleExportSubscribers}
                variant="outline"
                className="border-border bg-card/20 backdrop-blur-md hover:bg-primary/20 hover:border-primary transition-all"
              >
                <Download className="h-4 w-4 mr-2" />
                Export CSV
              </Button>
            </div>

            <Card className="bg-card/20 backdrop-blur-xl border-border shadow-xl overflow-hidden">
              <CardHeader>
                <CardTitle className="text-foreground">Subscriber Statistics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-lg bg-primary/20 border border-border">
                    <p className="text-sm text-muted-foreground mb-1">Total Subscribers</p>
                    <p className="text-3xl font-bold text-foreground">{subscribers.length}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-gradient-to-br from-green-500/20 to-transparent border border-green-500/30">
                    <p className="text-sm text-green-300/80 mb-1">Active</p>
                    <p className="text-3xl font-bold text-green-300">{subscribers.filter(s => s.status === "active").length}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-gradient-to-br from-red-500/20 to-transparent border border-red-500/30">
                    <p className="text-sm text-red-300/80 mb-1">Unsubscribed</p>
                    <p className="text-3xl font-bold text-red-300">{subscribers.filter(s => s.status === "unsubscribed").length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="rounded-2xl border border-border/50 overflow-hidden">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50 border-border hover:bg-muted/50">
                      <TableHead className="text-muted-foreground">Name</TableHead>
                      <TableHead className="text-muted-foreground">Email</TableHead>
                      <TableHead className="text-muted-foreground">Preferred Service</TableHead>
                      <TableHead className="text-muted-foreground">Joined Date</TableHead>
                      <TableHead className="text-muted-foreground">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {subscribers.map((subscriber) => (
                      <TableRow key={subscriber.id} className="border-border/50 hover:bg-accent/50">
                        <TableCell className="font-medium text-foreground">{subscriber.name}</TableCell>
                        <TableCell className="text-muted-foreground">{subscriber.email}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {subscriber.preferredServiceDay ? (
                            <span className="text-xs px-2 py-1 rounded-full bg-primary/20 text-primary">
                              {subscriber.preferredServiceDay === 'sun' ? 'Sunday' : subscriber.preferredServiceDay === 'tue' ? 'Tuesday' : 'Friday'}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">None</span>
                          )}
                        </TableCell>
                        <TableCell className="text-muted-foreground">{new Date(subscriber.subscribedAt).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <span
                            className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                              subscriber.status === "active"
                                ? "bg-green-500/20 text-green-400"
                                : "bg-red-500/20 text-red-400"
                            }`}
                          >
                            {subscriber.status}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </TabsContent>

          {/* Worship & Prayer Tab */}
          <TabsContent value="worship-prayer" className="mt-0 space-y-6">
            <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
              <div>
                <h2 className="font-serif text-2xl xs:text-3xl font-bold tracking-tight">Worship & Prayer</h2>
                <p className="text-muted-foreground mt-1">Manage worship sessions and prayer content</p>
              </div>
              <Dialog open={worshipPrayerDialogOpen} onOpenChange={setWorshipPrayerDialogOpen}>
                <DialogTrigger asChild>
                  <Button
                    className="bg-[#FDFBF7] text-[#050505] hover:bg-[#F3F0E6] h-10 rounded-lg font-medium text-sm transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:scale-[1.02] active:scale-[0.98]"
                    onClick={openAddWorshipPrayerDialog}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add New Item
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-[calc(100vw-16px)] xs:max-w-lg sm:max-w-2xl lg:max-w-3xl max-h-[90dvh] overflow-y-auto rounded-2xl border-border/50 shadow-2xl">
                  <DialogHeader>
                    <DialogTitle className="text-2xl text-foreground">
                      {editingWorshipPrayer ? "Edit Item" : "Add New Item"}
                    </DialogTitle>
                    <DialogDescription>
                      {editingWorshipPrayer ? "Update worship or prayer details" : "Create a new worship or prayer entry"}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-5">
                    <div>
                      <Label className="mb-2 block">Title *</Label>
                      <Input
                        value={worshipPrayerForm.title}
                        onChange={(e) => setWorshipPrayerForm({ ...worshipPrayerForm, title: e.target.value })}
                        placeholder="Sunday Morning Worship"
                        className="rounded-xl border-border/60 focus:border-primary/50"
                      />
                    </div>

                    <div>
                      <Label className="mb-2 block">Category *</Label>
                      <Select value={worshipPrayerForm.category} onValueChange={(value: 'worship' | 'prayer') => setWorshipPrayerForm({ ...worshipPrayerForm, category: value })}>
                        <SelectTrigger className="rounded-xl border-border/60 focus:border-primary/50">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="worship">Worship</SelectItem>
                          <SelectItem value="prayer">Prayer</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label className="mb-2 flex items-center gap-2">
                        <Video className="h-4 w-4" />
                        YouTube URL
                      </Label>
                      <Input
                        value={worshipPrayerForm.videoUrl}
                        onChange={(e) => setWorshipPrayerForm({ ...worshipPrayerForm, videoUrl: e.target.value })}
                        placeholder="https://www.youtube.com/watch?v=..."
                        className="rounded-xl border-border/60 focus:border-primary/50"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="mb-2 block">Start Time (MM:SS)</Label>
                        <Input
                          value={worshipPrayerForm.startTime}
                          onChange={(e) => setWorshipPrayerForm({ ...worshipPrayerForm, startTime: e.target.value })}
                          placeholder="0:00"
                          className="rounded-xl border-border/60 focus:border-primary/50"
                        />
                      </div>
                      <div>
                        <Label className="mb-2 block">End Time (MM:SS)</Label>
                        <Input
                          value={worshipPrayerForm.endTime}
                          onChange={(e) => setWorshipPrayerForm({ ...worshipPrayerForm, endTime: e.target.value })}
                          placeholder="45:30"
                          className="rounded-xl border-border/60 focus:border-primary/50"
                        />
                      </div>
                    </div>

                    <div>
                      <Label className="mb-2 block">Lyrics / Description</Label>
                      <Textarea
                        value={worshipPrayerForm.lyrics}
                        onChange={(e) => setWorshipPrayerForm({ ...worshipPrayerForm, lyrics: e.target.value })}
                        placeholder="Enter lyrics or description..."
                        className="min-h-[100px] rounded-xl border-border/60 focus:border-primary/50"
                      />
                    </div>

                    <div>
                      <Label className="mb-2 block">Chord Chart (Optional)</Label>
                      <Textarea
                        value={worshipPrayerForm.chordChart}
                        onChange={(e) => setWorshipPrayerForm({ ...worshipPrayerForm, chordChart: e.target.value })}
                        placeholder="Paste chord chart content..."
                        className="min-h-[100px] font-mono rounded-xl border-border/60 focus:border-primary/50"
                      />
                    </div>

                    <div className="flex gap-3 pt-4">
                      <Button
                        onClick={handleSaveWorshipPrayer}
                        className="flex-1 bg-[#FDFBF7] text-[#050505] hover:bg-[#F3F0E6] h-10 rounded-lg font-medium text-sm transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:scale-[1.02] active:scale-[0.98]"
                      >
                        {editingWorshipPrayer ? "Update" : "Create"} Item
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setWorshipPrayerDialogOpen(false)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {worshipPrayerItems.map((item) => (
                <Card key={item.id} className="bg-card/20 backdrop-blur-xl border-border hover:border-primary/50 transition-all shadow-lg hover:shadow-primary/10 flex flex-col overflow-hidden">
                  {item.videoUrl && extractYouTubeVideoId(item.videoUrl) && (
                    <div className="w-full aspect-video overflow-hidden relative group">
                      <img
                        src={`https://img.youtube.com/vi/${extractYouTubeVideoId(item.videoUrl)}/mqdefault.jpg`}
                        alt={item.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />
                      <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-2 py-1 rounded-md flex items-center gap-1">
                        <Video className="h-3 w-3" />
                        Video
                      </div>
                    </div>
                  )}
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium mb-2 ${
                          item.category === 'worship' 
                            ? "bg-purple-500/20 text-purple-400" 
                            : "bg-blue-500/20 text-blue-400"
                        }`}>
                          {item.category === 'worship' ? <Music className="h-3 w-3 mr-1" /> : <MessageCircle className="h-3 w-3 mr-1" />}
                          {item.category.charAt(0).toUpperCase() + item.category.slice(1)}
                        </span>
                        <CardTitle className="text-lg text-foreground line-clamp-1">
                          {item.title}
                        </CardTitle>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 flex flex-col">
                    {item.lyrics && (
                      <p className="text-sm text-muted-foreground mb-4 line-clamp-3 flex-1">
                        {item.lyrics}
                      </p>
                    )}
                    <div className="flex gap-2 mt-auto">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 border-border hover:bg-primary/20 hover:text-primary"
                        onClick={() => openEditWorshipPrayerDialog(item)}
                      >
                        <Edit2 className="h-3 w-3 mr-1" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 border-border hover:bg-destructive/20 hover:text-destructive hover:border-destructive"
                        onClick={() => handleDeleteWorshipPrayer(item.id)}
                      >
                        <Trash2 className="h-3 w-3 mr-1" />
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="mt-0 space-y-6">
            <div>
              <h2 className="font-serif text-2xl xs:text-3xl font-bold tracking-tight mb-2">Site Settings</h2>
              <p className="text-muted-foreground">Configure your church website settings</p>
            </div>

            <Card className="bg-card/20 backdrop-blur-xl border-border shadow-xl">
              <CardHeader>
                <CardTitle className="text-foreground">Church Information</CardTitle>
                <CardDescription className="text-muted-foreground">Update your church details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-foreground mb-2 block">Church Name</Label>
                    <Input
                      className="bg-background/50 border-border/60 focus:border-primary/50 text-foreground rounded-xl"
                    />
                  </div>
                  <div>
                    <Label className="text-foreground mb-2 block">Email</Label>
                    <Input
                      defaultValue="info@otpchurch.org"
                      className="bg-background/50 border-border/60 focus:border-primary/50 text-foreground rounded-xl"
                    />
                  </div>
                  <div>
                    <Label className="text-foreground mb-2 block">Phone</Label>
                    <Input
                      defaultValue="+1 (234) 567-890"
                      className="bg-background/50 border-border/60 focus:border-primary/50 text-foreground rounded-xl"
                    />
                  </div>
                  <div>
                    <Label className="text-foreground mb-2 block">Location</Label>
                    <Input
                      defaultValue="123 Church Street, City, Country"
                      className="bg-background/50 border-border/60 focus:border-primary/50 text-foreground rounded-xl"
                    />
                  </div>
                </div>
                <Button className="bg-white text-black hover:bg-white/90 h-10 rounded-lg font-medium text-sm transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:scale-[1.02] active:scale-[0.98]">
                  Save Changes
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="mt-0 space-y-6">
            <div>
              <h2 className="font-serif text-2xl xs:text-3xl font-bold tracking-tight">Analytics Dashboard</h2>
              <p className="text-muted-foreground mt-1">Track website traffic and content engagement</p>
            </div>

            {analyticsLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <>
                {/* Traffic Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <Card className="bg-[#050505] border border-white/10">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                        <Eye className="h-4 w-4" />
                        Total Page Views
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold text-cyan-600 dark:text-cyan-400">
                        {analyticsData?.totalViews?.toLocaleString() || 0}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">Last 30 days</p>
                    </CardContent>
                  </Card>

                  <Card className="bg-[#050505] border border-white/10">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        Unique Visitors
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold text-purple-600 dark:text-purple-400">
                        {analyticsData?.uniqueVisitors?.toLocaleString() || 0}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">Last 30 days</p>
                    </CardContent>
                  </Card>

                  <Card className="bg-[#050505] border border-white/10 relative">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                        <Activity className="h-4 w-4" />
                        Active Now
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                        <span className="relative flex h-3 w-3">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                        </span>
                        {activeVisitors}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">Real-time visitors</p>
                    </CardContent>
                  </Card>
                </div>

                {/* Engagement Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <Card className="bg-[#050505] border border-white/10">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                        <Heart className="h-4 w-4" />
                        Total Likes
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold text-pink-600 dark:text-pink-400">
                        {sermonAnalytics.reduce((sum, s) => sum + s.likeCount, 0).toLocaleString()}
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-[#050505] border border-white/10">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                        <MessageCircle className="h-4 w-4" />
                        Total Comments
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold text-green-600 dark:text-green-400">
                        {sermonAnalytics.reduce((sum, s) => sum + s.commentCount, 0).toLocaleString()}
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-[#050505] border border-white/10">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                        <TrendingUp className="h-4 w-4" />
                        Bounce Rate
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold text-orange-600 dark:text-orange-400">
                        {analyticsData?.bounceRate?.toLocaleString() || 0}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">Single-page visits</p>
                    </CardContent>
                  </Card>

                  <Card className="bg-[#050505] border border-white/10">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        Avg. Visit Duration
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">
                        {analyticsData?.avgVisitDuration ? `${Math.round(analyticsData.avgVisitDuration / 1000)}s` : '0s'}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">Average time on site</p>
                    </CardContent>
                  </Card>
                </div>




                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Top Pages */}
                  <Card className="border-border">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <TrendingUp className="h-5 w-5 text-primary" />
                        Top Pages
                      </CardTitle>
                      <CardDescription>Most visited pages on your site</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {analyticsData?.topPages && analyticsData.topPages.length > 0 ? (
                        <div className="space-y-3">
                          {analyticsData.topPages.slice(0, 5).map((page, i) => (
                            <div key={i} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                              <div className="flex items-center gap-3">
                                <span className="text-sm font-bold text-muted-foreground">#{i + 1}</span>
                                <div>
                                  <p className="text-sm font-medium truncate max-w-[200px]">{page.pagePath}</p>
                                  <p className="text-xs text-muted-foreground capitalize">{page.pageType}</p>
                                </div>
                              </div>
                              <span className="text-sm font-bold text-primary">{page.views} views</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground text-center py-4">No page view data yet</p>
                      )}
                    </CardContent>
                  </Card>

                  {/* Views by Day */}
                  <Card className="border-border">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <BarChart3 className="h-5 w-5 text-primary" />
                        Recent Activity
                      </CardTitle>
                      <CardDescription>Page views over the last 7 days</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {analyticsData?.viewsByDay && analyticsData.viewsByDay.length > 0 ? (
                        <div className="space-y-2">
                          {analyticsData.viewsByDay.slice(0, 7).map((day, i) => (
                            <div key={i} className="flex items-center gap-3">
                              <span className="text-xs text-muted-foreground w-20">{day.date}</span>
                              <div className="flex-1 h-6 bg-muted/30 rounded overflow-hidden">
                                <div 
                                  className="h-full bg-gradient-to-r from-primary/80 to-primary rounded"
                                  style={{ 
                                    width: `${Math.min(100, (day.views / Math.max(...analyticsData.viewsByDay.map(d => d.views))) * 100)}%` 
                                  }}
                                />
                              </div>
                              <span className="text-sm font-medium w-12 text-right">{day.views}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground text-center py-4">No activity data yet</p>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Sermon Engagement Table */}
                <Card className="border-border">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BookOpen className="h-5 w-5 text-primary" />
                      Sermon Engagement
                    </CardTitle>
                    <CardDescription>Views, likes, and comments per sermon</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {sermonAnalytics.length > 0 ? (
                      <div className="rounded-2xl border border-border/50 overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/50">
                            <TableHead>Sermon Title</TableHead>
                            <TableHead className="text-center">Views</TableHead>
                            <TableHead className="text-center">Likes</TableHead>
                            <TableHead className="text-center">Comments</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {sermonAnalytics.slice(0, 10).map((sermon) => (
                            <TableRow key={sermon.id}>
                              <TableCell className="font-medium max-w-[300px] truncate">{sermon.title}</TableCell>
                              <TableCell className="text-center">
                                <span className="inline-flex items-center gap-1">
                                  <Eye className="h-3 w-3 text-cyan-500" />
                                  {sermon.viewCount}
                                </span>
                              </TableCell>
                              <TableCell className="text-center">
                                <span className="inline-flex items-center gap-1">
                                  <Heart className="h-3 w-3 text-pink-500" />
                                  {sermon.likeCount}
                                </span>
                              </TableCell>
                              <TableCell className="text-center">
                                <span className="inline-flex items-center gap-1">
                                  <MessageCircle className="h-3 w-3 text-green-500" />
                                  {sermon.commentCount}
                                </span>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground text-center py-4">No sermon engagement data yet</p>
                    )}
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          {/* Comments Tab */}
          <TabsContent value="comments" className="mt-0 space-y-6">
            <div>
              <h2 className="font-serif text-2xl xs:text-3xl font-bold tracking-tight">Comment Moderation</h2>
              <p className="text-muted-foreground mt-1">Review and approve pending comments</p>
            </div>
          
            {/* Pending Comments Moderation */}
            <Card className="border-border border-l-4 border-l-yellow-500">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageCircle className="h-5 w-5 text-yellow-500" />
                  Pending Comments ({pendingComments.length})
                </CardTitle>
                <CardDescription>Review and approve user comments</CardDescription>
              </CardHeader>
              <CardContent>
                {pendingComments.length > 0 ? (
                  <div className="space-y-4">
                    {pendingComments.map((comment) => (
                      <div key={comment.id} className="flex flex-col md:flex-row gap-4 p-4 bg-muted/20 rounded-lg border border-border">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="font-bold text-sm bg-primary/10 text-primary px-2 py-0.5 rounded">
                              {comment.authorName}
                            </span>
                            {comment.authorEmail && (
                              <span className="text-xs text-muted-foreground">&lt;{comment.authorEmail}&gt;</span>
                            )}
                            <span className="text-xs text-muted-foreground ml-auto">
                              {new Date(comment.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-sm italic text-muted-foreground mb-2">
                            on Sermon ID: {comment.sermonId}
                          </p>
                          <p className="text-sm bg-background p-3 rounded border border-border">
                            {comment.content}
                          </p>
                        </div>
                        <div className="flex md:flex-col gap-2 justify-center">
                          <Button 
                            size="sm" 
                            className="bg-green-600 hover:bg-green-700 text-white"
                            onClick={() => handleApproveComment(comment.id)}
                          >
                            <CheckCircle2 className="h-4 w-4 mr-1" /> Approve
                          </Button>
                          <Button 
                            size="sm" 
                            variant="destructive"
                            onClick={() => handleDeleteComment(comment.id)}
                          >
                            <Trash2 className="h-4 w-4 mr-1" /> Delete
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <CheckCircle2 className="h-12 w-12 mx-auto mb-3 opacity-20" />
                    <p>No pending comments to review.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
}

