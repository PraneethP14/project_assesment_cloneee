import React from 'react';
import { Play, Download, Trash2, Eye, FileVideo } from 'lucide-react';
import axios from 'axios';

interface Video {
  id: string;
  filename: string;
  originalName: string;
  size: number;
  status: 'uploaded' | 'processing' | 'completed';
  script?: string;
  processedUrl?: string;
  uploadDate?: string;
}

interface VideoListProps {
  videos: Video[];
  onVideoSelect: (video: Video) => void;
  onVideoUpdate: (video: Video) => void;
}

const VideoList: React.FC<VideoListProps> = ({ videos, onVideoSelect, onVideoUpdate }) => {

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'Unknown';
    return new Date(dateString).toLocaleDateString() + ' ' + new Date(dateString).toLocaleTimeString();
  };

  const handleExportVideo = async (video: Video) => {
    try {
      const response = await axios.post(`http://localhost:5000/api/export/${video.id}`);
      const { exportLink } = response.data;
      
      const link = document.createElement('a');
      link.href = exportLink;
      link.download = `processed-${video.originalName}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Export failed:', error);
      alert('Failed to export video');
    }
  };

  const handleDeleteVideo = async (videoId: string) => {
    if (window.confirm('Are you sure you want to delete this video?')) {
      // In a real implementation, you would call a delete API endpoint
      console.log('Delete video:', videoId);
      // For now, we'll just remove it from the local state
      // onVideoUpdate would need to handle deletion
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'processing':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return '✓';
      case 'processing':
        return '⟳';
      default:
        return '○';
    }
  };

  if (videos.length === 0) {
    return (
      <div className="max-w-4xl mx-auto text-center">
        <div className="bg-white rounded-xl shadow-lg p-12">
          <FileVideo className="h-24 w-24 text-gray-400 mx-auto mb-6" />
          <h2 className="text-2xl font-bold text-gray-900 mb-4">No videos yet</h2>
          <p className="text-lg text-gray-600 mb-8">
            Upload your first video to get started with AI-powered content creation
          </p>
          <button
            onClick={() => window.history.back()}
            className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Play className="h-5 w-5 mr-2" />
            Upload First Video
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Video Library</h2>
        <p className="text-lg text-gray-600">
          Manage and organize your AI-enhanced videos
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        {/* Table Header */}
        <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">
              {videos.length} {videos.length === 1 ? 'Video' : 'Videos'}
            </h3>
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-600">
                {videos.filter(v => v.status === 'completed').length} completed
              </span>
              <span className="text-gray-400">•</span>
              <span className="text-sm text-gray-600">
                {videos.filter(v => v.status === 'processing').length} processing
              </span>
            </div>
          </div>
        </div>

        {/* Video List */}
        <div className="divide-y divide-gray-200">
          {videos.map((video) => (
            <div key={video.id} className="p-6 hover:bg-gray-50 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4 flex-1">
                  {/* Video Thumbnail */}
                  <div className="flex-shrink-0">
                    <div className="w-20 h-14 bg-gray-200 rounded-lg flex items-center justify-center">
                      <Play className="h-6 w-6 text-gray-400" />
                    </div>
                  </div>

                  {/* Video Info */}
                  <div className="flex-1 min-w-0">
                    <h4 className="text-lg font-medium text-gray-900 truncate">
                      {video.originalName}
                    </h4>
                    <div className="flex items-center space-x-4 mt-1 text-sm text-gray-600">
                      <span>{formatFileSize(video.size)}</span>
                      <span>•</span>
                      <span>{formatDate(video.uploadDate)}</span>
                    </div>
                  </div>

                  {/* Status */}
                  <div className="flex-shrink-0">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(video.status)}`}>
                      <span className="mr-1">{getStatusIcon(video.status)}</span>
                      {video.status.charAt(0).toUpperCase() + video.status.slice(1)}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-2 ml-4">
                  <button
                    onClick={() => onVideoSelect(video)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Edit video"
                  >
                    <Eye className="h-5 w-5" />
                  </button>
                  
                  {video.status === 'completed' && (
                    <button
                      onClick={() => handleExportVideo(video)}
                      className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                      title="Export video"
                    >
                      <Download className="h-5 w-5" />
                    </button>
                  )}
                  
                  <button
                    onClick={() => handleDeleteVideo(video.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete video"
                  >
                    <Trash2 className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Script Preview */}
              {video.script && (
                <div className="mt-4 pl-24">
                  <p className="text-sm text-gray-600 line-clamp-2">
                    {video.script}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Stats Section */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Videos</p>
              <p className="text-2xl font-bold text-gray-900">{videos.length}</p>
            </div>
            <FileVideo className="h-8 w-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Completed</p>
              <p className="text-2xl font-bold text-green-600">
                {videos.filter(v => v.status === 'completed').length}
              </p>
            </div>
            <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
              <span className="text-green-600 font-bold">✓</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Processing</p>
              <p className="text-2xl font-bold text-yellow-600">
                {videos.filter(v => v.status === 'processing').length}
              </p>
            </div>
            <div className="h-8 w-8 bg-yellow-100 rounded-full flex items-center justify-center">
              <span className="text-yellow-600 font-bold">⟳</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoList;
