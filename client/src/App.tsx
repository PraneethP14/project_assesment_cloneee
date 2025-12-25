import React, { useState, useEffect } from 'react';
import { Upload, Settings, Sparkles, Loader } from 'lucide-react';
import io from 'socket.io-client';
import SimpleVideoUpload from './components/SimpleVideoUpload';
import VideoEditor from './components/VideoEditor';

interface Video {
  id: string;
  filename: string;
  originalName: string;
  size: number;
  status: 'uploaded' | 'processing' | 'completed' | 'error';
  script?: string;
  voiceover?: string;
  processedUrl?: string;
  processedFilename?: string;
  error?: string;
  uploadDate?: string;
}

function App() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const [currentView, setCurrentView] = useState<'upload' | 'library' | 'editor'>('upload');
  const [isProcessing, setIsProcessing] = useState(false);

  // Initialize Socket.IO connection
  useEffect(() => {
    const newSocket = io('http://localhost:5000', {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5
    });

    newSocket.on('connect', () => {
      console.log('Connected to server');
    });

    newSocket.on('initial-videos', (initialVideos: Video[]) => {
      setVideos(initialVideos);
    });

    newSocket.on('video-status', (data: { videoId: string; status: string; video?: Video }) => {
      setVideos(prev => 
        prev.map(v => v.id === data.videoId ? { ...v, status: data.status as Video['status'], ...data.video } : v)
      );
      if (selectedVideo && selectedVideo.id === data.videoId) {
        setSelectedVideo({ ...selectedVideo, status: data.status as Video['status'], ...data.video });
      }
    });

    newSocket.on('video-list', (videoList: Video[]) => {
      setVideos(videoList);
    });

    return () => {
      newSocket.disconnect();
    };
  }, [selectedVideo]);

  const handleVideoUploaded = (video: Video) => {
    setVideos(prev => [...prev, video]);
    setSelectedVideo(video);
  };

  const handleProcessVideo = async (videoId: string, customizationOptions?: any) => {
    try {
      setIsProcessing(true);
      const response = await fetch(`http://localhost:5000/api/process/${videoId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(customizationOptions || {})
      });

      if (!response.ok) {
        throw new Error('Failed to process video');
      }

      const result = await response.json();
      console.log('Processing started with customization:', result);
    } catch (error) {
      console.error('Error processing video:', error);
      alert('Failed to process video. Make sure Cohere API key is configured.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExportVideo = async (videoId: string) => {
    try {
      const response = await fetch(`http://localhost:5000/api/export/${videoId}`, {
        method: 'POST'
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to export video');
      }

      const result = await response.json();
      console.log('Export result:', result);
      
      // Show export success message with download links
      alert(`✅ Export successful!\n\nYour processed video has been exported with:\n✓ AI-Enhanced Video\n✓ Generated Script\n✓ Voiceover Text\n✓ AI Content Summary\n✓ Metadata\n\nStarting downloads...`);
      
      // Trigger downloads with proper URLs
      if (result.downloadUrls) {
        // Download video file (with delay)
        setTimeout(() => {
          const videoLink = document.createElement('a');
          videoLink.href = `http://localhost:5000${result.downloadUrls.video}`;
          videoLink.download = `processed-video-${result.exportId}.mp4`;
          videoLink.setAttribute('target', '_blank');
          document.body.appendChild(videoLink);
          videoLink.click();
          document.body.removeChild(videoLink);
          console.log('Video download started');
        }, 500);
        
        // Download AI content file
        setTimeout(() => {
          const aiLink = document.createElement('a');
          aiLink.href = `http://localhost:5000${result.downloadUrls.aicontent}`;
          aiLink.download = `aicontent-${result.exportId}.txt`;
          aiLink.setAttribute('target', '_blank');
          document.body.appendChild(aiLink);
          aiLink.click();
          document.body.removeChild(aiLink);
          console.log('AI content download started');
        }, 1000);

        // Download script
        setTimeout(() => {
          const scriptLink = document.createElement('a');
          scriptLink.href = `http://localhost:5000${result.downloadUrls.script}`;
          scriptLink.download = `script-${result.exportId}.txt`;
          scriptLink.setAttribute('target', '_blank');
          document.body.appendChild(scriptLink);
          scriptLink.click();
          document.body.removeChild(scriptLink);
          console.log('Script download started');
        }, 1500);

        // Download voiceover
        setTimeout(() => {
          const voiceLink = document.createElement('a');
          voiceLink.href = `http://localhost:5000${result.downloadUrls.voiceover}`;
          voiceLink.download = `voiceover-${result.exportId}.txt`;
          voiceLink.setAttribute('target', '_blank');
          document.body.appendChild(voiceLink);
          voiceLink.click();
          document.body.removeChild(voiceLink);
          console.log('Voiceover download started');
        }, 2000);

        // Download metadata
        setTimeout(() => {
          const metaLink = document.createElement('a');
          metaLink.href = `http://localhost:5000${result.downloadUrls.metadata}`;
          metaLink.download = `metadata-${result.exportId}.json`;
          metaLink.setAttribute('target', '_blank');
          document.body.appendChild(metaLink);
          metaLink.click();
          document.body.removeChild(metaLink);
          console.log('Metadata download started');
        }, 2500);
      }
    } catch (error) {
      console.error('Error exporting video:', error);
      alert(`❌ Export failed:\n${error instanceof Error ? error.message : 'Please try again'}`);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0f172a, #1e293b)',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      {/* Header */}
      <header style={{
        background: 'linear-gradient(90deg, #1e293b, #334155)',
        boxShadow: '0 10px 25px rgba(0, 0, 0, 0.3)',
        borderBottom: '1px solid rgba(148, 163, 184, 0.2)',
        position: 'sticky',
        top: 0,
        zIndex: 40
      }}>
        <div style={{
          maxWidth: '1280px',
          margin: '0 auto',
          padding: '0 1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: '4.5rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Sparkles size={36} style={{ color: '#60a5fa' }} />
            <h1 style={{
              fontSize: '1.75rem',
              fontWeight: '800',
              background: 'linear-gradient(135deg, #60a5fa, #a78bfa)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              margin: 0
            }}>
              Clueso Clone
            </h1>
          </div>
          <nav style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={() => setCurrentView('upload')}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '0.625rem 1.25rem',
                borderRadius: '0.75rem',
                fontWeight: '600',
                border: '1px solid transparent',
                background: currentView === 'upload' 
                  ? 'linear-gradient(135deg, #3b82f6, #2563eb)'
                  : 'rgba(148, 163, 184, 0.1)',
                color: currentView === 'upload' ? 'white' : '#cbd5e1',
                cursor: 'pointer',
                transition: 'all 0.3s',
                fontSize: '0.95rem'
              }}
              onMouseEnter={(e) => currentView !== 'upload' && (e.currentTarget.style.background = 'rgba(148, 163, 184, 0.2)')}
              onMouseLeave={(e) => currentView !== 'upload' && (e.currentTarget.style.background = 'rgba(148, 163, 184, 0.1)')}
            >
              <Upload size={18} style={{ marginRight: '0.5rem' }} />
              Upload
            </button>
            <button
              onClick={() => setCurrentView('library')}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '0.625rem 1.25rem',
                borderRadius: '0.75rem',
                fontWeight: '600',
                border: '1px solid transparent',
                background: currentView === 'library'
                  ? 'linear-gradient(135deg, #3b82f6, #2563eb)'
                  : 'rgba(148, 163, 184, 0.1)',
                color: currentView === 'library' ? 'white' : '#cbd5e1',
                cursor: 'pointer',
                transition: 'all 0.3s',
                fontSize: '0.95rem'
              }}
              onMouseEnter={(e) => currentView !== 'library' && (e.currentTarget.style.background = 'rgba(148, 163, 184, 0.2)')}
              onMouseLeave={(e) => currentView !== 'library' && (e.currentTarget.style.background = 'rgba(148, 163, 184, 0.1)')}
            >
              <Settings size={18} style={{ marginRight: '0.5rem' }} />
              Library ({videos.length})
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main style={{
        maxWidth: '1280px',
        margin: '0 auto',
        padding: '3rem 1rem'
      }}>
        {currentView === 'upload' && (
          <SimpleVideoUpload
            onVideoUploaded={handleVideoUploaded}
          />
        )}
        
        {currentView === 'editor' && selectedVideo && (
          <VideoEditor
            video={selectedVideo}
            onBack={() => {
              setCurrentView('library');
              setSelectedVideo(null);
            }}
            onProcess={(customizationOptions) => handleProcessVideo(selectedVideo.id, customizationOptions)}
            onExport={() => handleExportVideo(selectedVideo.id)}
            isProcessing={isProcessing}
          />
        )}
        
        {currentView === 'library' && (
          <div>
            <h2 style={{
              fontSize: '2rem',
              fontWeight: '800',
              marginBottom: '2rem',
              color: '#f1f5f9'
            }}>
              📹 Video Library ({videos.length} {videos.length === 1 ? 'video' : 'videos'})
            </h2>
            {videos.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '4rem 2rem',
                backgroundColor: 'linear-gradient(135deg, #1e293b, #0f172a)',
                borderRadius: '1rem',
                border: '2px dashed rgba(148, 163, 184, 0.3)'
              }}>
                <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🎬</div>
                <h3 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '0.5rem', color: '#f1f5f9' }}>
                  No videos yet
                </h3>
                <p style={{ color: '#94a3b8', marginBottom: '2rem' }}>
                  Upload your first video to get started with AI editing
                </p>
                <button
                  onClick={() => setCurrentView('upload')}
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '0.75rem',
                    cursor: 'pointer',
                    fontWeight: '600',
                    fontSize: '1rem',
                    boxShadow: '0 4px 15px rgba(59, 130, 246, 0.3)',
                    transition: 'all 0.3s'
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-2px)', e.currentTarget.style.boxShadow = '0 6px 20px rgba(59, 130, 246, 0.4)')}
                  onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)', e.currentTarget.style.boxShadow = '0 4px 15px rgba(59, 130, 246, 0.3)')}
                >
                  Upload First Video
                </button>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '1rem' }}>
                {videos.map((video) => (
                  <div key={video.id} style={{
                    backgroundColor: 'linear-gradient(135deg, #1e293b, #0f172a)',
                    padding: '1.5rem',
                    borderRadius: '1rem',
                    border: '1px solid rgba(148, 163, 184, 0.2)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    backdropFilter: 'blur(10px)',
                    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
                    transition: 'all 0.3s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-4px)';
                    e.currentTarget.style.borderColor = 'rgba(96, 165, 250, 0.5)';
                    e.currentTarget.style.boxShadow = '0 12px 24px rgba(59, 130, 246, 0.2)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.borderColor = 'rgba(148, 163, 184, 0.2)';
                    e.currentTarget.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.1)';
                  }}
                  >
                    <div style={{ flex: 1 }}>
                      <h4 style={{
                        fontWeight: '600',
                        marginBottom: '0.5rem',
                        color: '#f1f5f9',
                        fontSize: '1.05rem',
                        margin: 0
                      }}>
                        🎥 {video.originalName}
                      </h4>
                      <p style={{ fontSize: '0.875rem', color: '#94a3b8', marginBottom: '0.75rem', margin: 0 }}>
                        {(video.size / (1024 * 1024)).toFixed(2)} MB • {video.uploadDate ? new Date(video.uploadDate).toLocaleDateString() : 'Unknown date'}
                      </p>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.375rem 0.75rem',
                        borderRadius: '0.5rem',
                        fontSize: '0.8rem',
                        fontWeight: '600',
                        backgroundColor: video.status === 'completed' 
                          ? 'rgba(16, 185, 129, 0.1)'
                          : video.status === 'processing'
                          ? 'rgba(245, 158, 11, 0.1)'
                          : video.status === 'error'
                          ? 'rgba(239, 68, 68, 0.1)'
                          : 'rgba(59, 130, 246, 0.1)',
                        color: video.status === 'completed'
                          ? '#10b981'
                          : video.status === 'processing'
                          ? '#f59e0b'
                          : video.status === 'error'
                          ? '#ef4444'
                          : '#60a5fa',
                        border: `1px solid ${
                          video.status === 'completed'
                            ? 'rgba(16, 185, 129, 0.3)'
                            : video.status === 'processing'
                            ? 'rgba(245, 158, 11, 0.3)'
                            : video.status === 'error'
                            ? 'rgba(239, 68, 68, 0.3)'
                            : 'rgba(96, 165, 250, 0.3)'
                        }`
                      }}>
                        {video.status === 'processing' && <Loader size={12} style={{ animation: 'spin 1s linear infinite' }} />}
                        {video.status === 'completed' && '✓'}
                        {video.status === 'error' && '⚠'}
                        {video.status === 'uploaded' && '📤'}
                        &nbsp;
                        {video.status.charAt(0).toUpperCase() + video.status.slice(1)}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: '0.75rem' }}>
                      <button
                        onClick={() => {
                          setSelectedVideo(video);
                          setCurrentView('editor');
                        }}
                        style={{
                          padding: '0.625rem 1rem',
                          background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
                          color: 'white',
                          border: 'none',
                          borderRadius: '0.625rem',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.375rem',
                          fontWeight: '600',
                          fontSize: '0.9rem',
                          boxShadow: '0 2px 8px rgba(59, 130, 246, 0.3)',
                          transition: 'all 0.3s'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'translateY(-2px)';
                          e.currentTarget.style.boxShadow = '0 4px 12px rgba(59, 130, 246, 0.4)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'translateY(0)';
                          e.currentTarget.style.boxShadow = '0 2px 8px rgba(59, 130, 246, 0.3)';
                        }}
                      >
                        <Settings size={16} />
                        Edit
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default App;
