import React, { useState, useRef } from 'react';
import { Upload, Play, FileVideo } from 'lucide-react';
import axios from 'axios';

interface Video {
  id: string;
  filename: string;
  originalName: string;
  size: number;
  status: 'uploaded' | 'processing' | 'completed';
  script?: string;
  processedUrl?: string;
}

interface VideoUploadProps {
  onVideoUploaded: (video: Video) => void;
}

const VideoUpload: React.FC<VideoUploadProps> = ({ onVideoUploaded }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!file.type.startsWith('video/')) {
      alert('Please select a video file');
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('video', file);

    try {
      const response = await axios.post('http://localhost:5000/api/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(progress);
          }
        },
      });

      onVideoUploaded(response.data.video);
      setIsUploading(false);
      setUploadProgress(0);
    } catch (error) {
      console.error('Upload failed:', error);
      alert('Failed to upload video');
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">
          Create Amazing Videos with AI
        </h2>
        <p className="text-lg text-gray-600">
          Upload your screen recording and let AI transform it into professional content
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-lg p-8">
        <div
          className={`upload-area border-2 rounded-lg p-12 text-center cursor-pointer transition-all ${
            isDragging ? 'drag-over' : ''
          } ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => !isUploading && fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={handleFileSelect}
            className="hidden"
            disabled={isUploading}
          />

          {isUploading ? (
            <div className="space-y-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              <div>
                <p className="text-lg font-medium text-gray-900">Uploading...</p>
                <p className="text-sm text-gray-600 mt-2">{uploadProgress}%</p>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                ></div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <Upload className="h-16 w-16 text-blue-600 mx-auto" />
              <div>
                <p className="text-xl font-semibold text-gray-900">
                  Drop your video here or click to browse
                </p>
                <p className="text-sm text-gray-600 mt-2">
                  Supports MP4, WebM, MOV, AVI (Max 100MB)
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <FileVideo className="h-8 w-8 text-blue-600 mx-auto mb-2" />
            <h3 className="font-semibold text-gray-900">Record or Upload</h3>
            <p className="text-sm text-gray-600 mt-1">
              Upload existing recordings or create new ones
            </p>
          </div>
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <Play className="h-8 w-8 text-green-600 mx-auto mb-2" />
            <h3 className="font-semibold text-gray-900">AI Magic</h3>
            <p className="text-sm text-gray-600 mt-1">
              AI enhances your content with voiceovers and effects
            </p>
          </div>
          <div className="text-center p-4 bg-purple-50 rounded-lg">
            <Upload className="h-8 w-8 text-purple-600 mx-auto mb-2" />
            <h3 className="font-semibold text-gray-900">Export & Share</h3>
            <p className="text-sm text-gray-600 mt-1">
              Download or share your creation instantly
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoUpload;
