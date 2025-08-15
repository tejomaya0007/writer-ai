import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  Box,
  Button,
  TextField,
  Typography,
  Paper,
  Grid,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  IconButton,
  Tooltip,
  Divider,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Snackbar,
  Alert,
  AlertColor,
  CircularProgress,
  SelectChangeEvent,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import ImageIcon from '@mui/icons-material/Image';
import DownloadIcon from '@mui/icons-material/Download';
import RefreshIcon from '@mui/icons-material/Refresh';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import AudioFileIcon from '@mui/icons-material/AudioFile';
import DescriptionIcon from '@mui/icons-material/Description';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import AddIcon from '@mui/icons-material/Add';
import { styled } from '@mui/material/styles';

// Constants
const GENRES = [
  'Fiction', 'Mystery', 'Romance', 'Sci-Fi', 'Fantasy', 'Horror', 
  'Thriller', 'Adventure', 'Biography', 'History', 'Poetry', 'Drama', 'Screenplay'
] as const;

type Genre = typeof GENRES[number];

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface FormatOption {
  value: string;
  label: string;
}

interface ImageAnalysis {
  description: string;
  isLoading: boolean;
  error: string | null;
}

const FORMAT_CATEGORIES = [
  { 
    id: 'short_story', 
    label: 'Short Story',
    formats: [
      { value: 'flash', label: 'Flash Fiction', description: 'Very short stories under 1,000 words' },
      { value: 'short', label: 'Short Story', description: 'Complete stories between 1,000-7,500 words' },
      { value: 'novelette', label: 'Novelette', description: 'Longer stories between 7,500-17,500 words' }
    ]
  },
  { 
    id: 'novel', 
    label: 'Novel',
    formats: [
      { value: 'chapter', label: 'Chapter', description: 'A single chapter from a novel' },
      { value: 'outline', label: 'Outline', description: 'Detailed chapter-by-chapter outline' },
      { value: 'synopsis', label: 'Synopsis', description: 'Brief summary of the entire story' }
    ]
  },
  { 
    id: 'screenplay', 
    label: 'Screenplay',
    formats: [
      { value: 'scene', label: 'Scene', description: 'A single scene with dialogue and action' },
      { value: 'treatment', label: 'Treatment', description: 'Narrative summary of the story' },
      { value: 'beat_sheet', label: 'Beat Sheet', description: 'Scene-by-scene breakdown' }
    ]
  },
  { 
    id: 'poem', 
    label: 'Poem',
    formats: [
      { value: 'haiku', label: 'Haiku', description: '3-line poem with 5-7-5 syllable structure' },
      { value: 'sonnet', label: 'Sonnet', description: '14-line poem with specific rhyme scheme' },
      { value: 'free_verse', label: 'Free Verse', description: 'Poem without regular meter or rhyme' }
    ]
  }
] as const;

const EXPORT_OPTIONS = [
  { value: 'txt', label: 'Text', icon: <DescriptionIcon /> },
  { value: 'pdf', label: 'PDF', icon: <PictureAsPdfIcon /> },
  { value: 'docx', label: 'Word', icon: <DescriptionIcon /> },
  { value: 'mp3', label: 'Audio', icon: <AudioFileIcon /> },
] as const;

// Styled Components
const OutputPaper = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(3),
  minHeight: '400px',
  maxHeight: '500px',
  overflowY: 'auto',
  backgroundColor: '#f8f9fa',
  border: '1px solid #dee2e6',
  borderRadius: '8px',
  marginBottom: theme.spacing(2),
  whiteSpace: 'pre-line',
}));

const InputPaper = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(2),
  backgroundColor: '#fff',
  border: '1px solid #dee2e6',
  borderRadius: '8px',
  marginBottom: theme.spacing(2),
}));

const Sidebar = styled(Paper)(({ theme }) => ({
  width: '250px',
  height: 'calc(100vh - 32px)',
  padding: theme.spacing(2),
  marginRight: theme.spacing(2),
  overflowY: 'auto',
  borderRadius: '8px',
  backgroundColor: '#f5f5f5',
}));

const MainContent = styled('div')({
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  height: 'calc(100vh - 32px)',
  overflow: 'hidden',
});

const ChatHistoryItem = styled(Paper)(({ theme, selected }: { theme?: any, selected: boolean }) => ({
  padding: theme.spacing(1.5),
  marginBottom: theme.spacing(1),
  cursor: 'pointer',
  backgroundColor: selected ? theme.palette.primary.light : '#fff',
  color: selected ? '#fff' : 'inherit',
  '&:hover': {
    backgroundColor: selected ? theme.palette.primary.main : 'rgba(0, 0, 0, 0.04)',
  },
}));

// Memoized components to prevent unnecessary re-renders
const GenreSelect = React.memo(({ value, onChange }: { value: string; onChange: (value: string) => void }) => (
  <FormControl fullWidth size="small">
    <InputLabel>Genre</InputLabel>
    <Select value={value} onChange={(e) => onChange(e.target.value as string)} label="Genre">
      <MenuItem value=""><em>Auto-detect</em></MenuItem>
      {GENRES.map((genre) => (
        <MenuItem key={genre} value={genre}>{genre}</MenuItem>
      ))}
    </Select>
  </FormControl>
));

const WorkTypeSelect = React.memo(({ 
  value, 
  onChange 
}: { 
  value: string; 
  onChange: (value: string) => void 
}) => (
  <FormControl fullWidth size="small">
    <InputLabel>Work Type</InputLabel>
    <Select value={value} onChange={(e) => onChange(e.target.value as string)} label="Work Type">
      <MenuItem value="short_story">Short Story</MenuItem>
      <MenuItem value="novel">Novel</MenuItem>
      <MenuItem value="screenplay">Screenplay</MenuItem>
      <MenuItem value="poem">Poem</MenuItem>
    </Select>
  </FormControl>
));

const FormatSelect = React.memo(({ 
  workType, 
  value, 
  onChange 
}: { 
  workType: string; 
  value: string; 
  onChange: (value: string) => void 
}) => {
  const currentCategory = FORMAT_CATEGORIES.find(cat => cat.id === workType);
  const formats = currentCategory?.formats || [];
  
  return (
    <FormControl fullWidth size="small">
      <InputLabel>Format</InputLabel>
      <Select 
        value={value} 
        onChange={(e) => onChange(e.target.value as string)} 
        label="Format"
        disabled={!workType}
      >
        {formats.map((format) => (
          <MenuItem key={format.value} value={format.value}>
            {format.label}
          </MenuItem>
        ))}
      </Select>
      {value && (
        <Typography variant="caption" color="textSecondary" sx={{ mt: 1, display: 'block' }}>
          {formats.find(f => f.value === value)?.description}
        </Typography>
      )}
    </FormControl>
  );
});

const StoryGenerator: React.FC = () => {
  // State
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedGenre, setSelectedGenre] = useState<Genre>('Fiction');
  const [selectedCategory, setSelectedCategory] = useState('short_story');
  const [selectedFormat, setSelectedFormat] = useState('short');
  const [formatDescription, setFormatDescription] = useState('Complete stories between 1,000-7,500 words');
  const [isFormatSelected, setIsFormatSelected] = useState(false);
  const [isFormatDialogOpen, setIsFormatDialogOpen] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<File | null>(null);
  const [imageAnalysis, setImageAnalysis] = useState<ImageAnalysis>({
    description: '',
    isLoading: false,
    error: null,
  });
  const [messages, setMessages] = useState<Message[]>([]);
  const [snackbar, setSnackbar] = useState<{ 
    open: boolean; 
    message: string; 
    severity: AlertColor;
  }>({ 
    open: false, 
    message: '', 
    severity: 'success' 
  });
  const [chats, setChats] = useState<Array<{
    id: string;
    title: string;
    lastUpdated: Date;
  }>>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [formatDialogOpen, setFormatDialogOpen] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const outputEndRef = useRef<HTMLDivElement>(null);

  // Get current category and its formats
  const currentCategory = useMemo(() => 
    FORMAT_CATEGORIES.find(cat => cat.id === selectedCategory) || FORMAT_CATEGORIES[0],
    [selectedCategory]
  );

  // Get selected format label
  const getSelectedFormatLabel = useCallback(() => {
    const format = currentCategory.formats.find(f => f.value === selectedFormat);
    return format ? format.label : 'Select Format';
  }, [currentCategory, selectedFormat]);

  // Update format description when format changes
  useEffect(() => {
    const format = currentCategory.formats.find(f => f.value === selectedFormat);
    if (format) {
      setFormatDescription(format.description);
    }
  }, [selectedFormat, currentCategory]);

  const handleNewChat = useCallback(() => {
    setCurrentChatId(null);
    setOutput('');
    setInput('');
  }, []);

  const handleChatSelect = useCallback((chatId: string) => {
    setCurrentChatId(chatId);
    // Load chat history here
  }, []);

  // Memoize the handleSend function to prevent unnecessary re-renders
  // Analyze image using vision model
  const analyzeImage = useCallback(async (imageFile: File) => {
    setImageAnalysis(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      const formData = new FormData();
      formData.append('image', imageFile);
      
      const response = await fetch('http://localhost:5000/api/analyze-image', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error('Failed to analyze image');
      }
      
      const data = await response.json();
      setImageAnalysis(prev => ({
        ...prev,
        description: data.description,
        isLoading: false
      }));
      
      return data.description;
    } catch (error) {
      console.error('Image analysis error:', error);
      setImageAnalysis(prev => ({
        ...prev,
        error: 'Failed to analyze image',
        isLoading: false
      }));
      return null;
    }
  }, []);

  // Handle file upload and trigger analysis
  const showSnackbar = useCallback((message: string, severity: AlertColor = 'info') => {
    setSnackbar({ open: true, message, severity });
  }, []);

  const handleCloseSnackbar = useCallback(() => {
    setSnackbar(prev => ({ ...prev, open: false }));
  }, []);

  const handleImageUpload = useCallback(async (file: File) => {
    setUploadedImage(file);
    setImageAnalysis({ description: '', isLoading: true, error: null });
    
    try {
      await analyzeImage(file);
    } catch (error) {
      console.error('Error processing image:', error);
      showSnackbar('Error processing image', 'error');
    }
  }, [analyzeImage, showSnackbar]);

  const handleSend = useCallback(async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;
    
    // Show format selection dialog if not already selected
    if (!isFormatSelected) {
      setIsFormatDialogOpen(true);
      return;
    }
    
    try {
      setIsLoading(true);
      setOutput('Generating your story...');
      
      const response = await fetch('http://localhost:5000/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: input,
          genre: selectedGenre,
          work_type: selectedCategory,
          format: selectedFormat,
          word_limit: 1000, // Default word limit, can be made configurable
        }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to generate story');
      }
      
      const data = await response.json();
      setOutput(data.story);
      
      // Add to chat history
      const newMessage: Message = {
        role: 'assistant',
        content: data.story,
        timestamp: new Date().toISOString(),
      };
      
      setMessages(prev => [...prev, newMessage]);
      
    } catch (error) {
      console.error('Error generating story:', error);
      setOutput('Error generating story. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [input, selectedGenre, selectedCategory, selectedFormat, uploadedImage, imageAnalysis, currentCategory, formatDescription]);

  const handleExport = useCallback(async (format: string) => {
    try {
      const response = await fetch('http://localhost:5000/api/export', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: output,
          format,
          title: `story_${new Date().toISOString().split('T')[0]}`
        }),
      });

      if (!response.ok) throw new Error('Export failed');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `story.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      
      showSnackbar(`Exported as ${format.toUpperCase()} successfully!`, 'success');
    } catch (error) {
      console.error('Export error:', error);
      showSnackbar('Export failed. Please try again.', 'error');
    }
  }, [output]);

  const handleMakeChanges = useCallback(() => {
    setInput(`Please make the following changes to the story: `);
  }, []);

  // Clear image and analysis when component unmounts
  useEffect(() => {
    return () => {
      if (uploadedImage) {
        URL.revokeObjectURL(URL.createObjectURL(uploadedImage));
      }
    };
  }, [uploadedImage]);

  const openProfessionalMode = useCallback(() => {
    const features = 'width=1200,height=800,menubar=no,toolbar=no,location=no,status=no';
    window.open('/professional', 'ProfessionalMode', features);
  }, []);

  // Auto-scroll to bottom of output
  useEffect(() => {
    if (outputEndRef.current) {
      outputEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [output]);

  // Handle format selection
  const handleFormatSelect = useCallback((format: string, categoryId?: string) => {
    if (categoryId) {
      setSelectedCategory(categoryId);
      // Set the first format of the new category as default
      const newCategory = FORMAT_CATEGORIES.find(cat => cat.id === categoryId);
      if (newCategory && newCategory.formats.length > 0) {
        setSelectedFormat(format || newCategory.formats[0].value);
        setFormatDescription(newCategory.formats[0].description);
      }
    } else {
      setSelectedFormat(format);
      // Update description when format changes within same category
      const currentCat = FORMAT_CATEGORIES.find(cat => cat.id === selectedCategory);
      const selectedFmt = currentCat?.formats.find(f => f.value === format);
      if (selectedFmt) {
        setFormatDescription(selectedFmt.description);
      }
    }
    setIsFormatSelected(true);
    setIsFormatDialogOpen(false);
  }, [selectedCategory]);

  // Handle category change
  const handleCategoryChange = (event: SelectChangeEvent) => {
    const newCategory = event.target.value as string;
    setSelectedCategory(newCategory);
    // Set default format for the new category
    const category = FORMAT_CATEGORIES.find(cat => cat.id === newCategory);
    if (category && category.formats.length > 0) {
      setSelectedFormat(category.formats[0].value);
      setFormatDescription(category.formats[0].description);
    } else {
      setSelectedFormat('');
      setFormatDescription('');
    }
    setIsFormatSelected(false);
  };

  const renderFormatDialog = () => (
    <Dialog open={isFormatDialogOpen} onClose={() => setIsFormatDialogOpen(false)} maxWidth="md" fullWidth>
      <DialogTitle>Select Output Format</DialogTitle>
      <DialogContent>
        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle1" gutterBottom>Select a category:</Typography>
          <FormControl fullWidth size="small" sx={{ mb: 3 }}>
            <InputLabel>Category</InputLabel>
            <Select
              value={selectedCategory}
              onChange={handleCategoryChange}
              label="Category"
              fullWidth
            >
              {FORMAT_CATEGORIES.map((category) => (
                <MenuItem key={category.id} value={category.id}>
                  {category.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <Typography variant="subtitle1" gutterBottom>Select a format:</Typography>
          <Grid container spacing={2}>
            {currentCategory?.formats.map((format) => (
              <Grid item xs={12} sm={6} md={4} key={format.value}>
                <Paper 
                  elevation={selectedFormat === format.value ? 3 : 1}
                  sx={{
                    p: 2,
                    cursor: 'pointer',
                    border: selectedFormat === format.value 
                      ? '2px solid #1976d2' 
                      : '1px solid #e0e0e0',
                    height: '100%',
                    '&:hover': {
                      borderColor: '#1976d2',
                      backgroundColor: 'rgba(25, 118, 210, 0.04)'
                    }
                  }}
                  onClick={() => handleFormatSelect(format.value)}
                >
                  <Typography variant="subtitle1" gutterBottom>
                    {format.label}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {format.description}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setIsFormatDialogOpen(false)}>Cancel</Button>
        <Button 
          variant="contained" 
          onClick={() => {
            setIsFormatDialogOpen(false);
            if (output) {
              handleSend(undefined);
            }
          }}
          disabled={!selectedFormat}
        >
          {output ? 'Regenerate' : 'Generate'}
        </Button>
      </DialogActions>
    </Dialog>
  );



  return (
    <Box display="flex" height="100vh" p={2}>
      {renderFormatDialog()}
      {/* Sidebar */}
      <Sidebar elevation={3}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6">Chats</Typography>
          <IconButton onClick={handleNewChat} size="small">
            <AddIcon />
          </IconButton>
        </Box>
        <Divider sx={{ mb: 2 }} />
        <Box>
          {chats.map((chat) => (
            <ChatHistoryItem 
              key={chat.id} 
              selected={currentChatId === chat.id}
              onClick={() => handleChatSelect(chat.id)}
            >
              <Typography noWrap>{chat.title || 'New Chat'}</Typography>
              <Typography variant="caption" color="textSecondary">
                {new Date(chat.lastUpdated).toLocaleString()}
              </Typography>
            </ChatHistoryItem>
          ))}
          {chats.length === 0 && (
            <Typography variant="body2" color="textSecondary" align="center" mt={2}>
              No chat history
            </Typography>
          )}
        </Box>
      </Sidebar>

      {/* Main Content */}
      <MainContent>
        <Box flex={1} overflow="auto" mb={2}>
          <OutputPaper elevation={0}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Box>
                <Typography variant="h6" color="textSecondary" gutterBottom>
                  {currentCategory?.formats.find(f => f.value === selectedFormat)?.label || 'Generated Content'}
                </Typography>
                <Chip 
                  label={`${currentCategory?.label} • ${selectedGenre}`}
                  size="small"
                  variant="outlined"
                  sx={{ mr: 1, mb: 1 }}
                />
                <Chip 
                  label={selectedFormat}
                  size="small"
                  color="primary"
                  variant="outlined"
                  onClick={() => setIsFormatDialogOpen(true)}
                  sx={{ cursor: 'pointer', mb: 1 }}
                />
              </Box>
              <Box>
                <Tooltip title="Regenerate with current settings">
                  <Button 
                    variant="outlined" 
                    size="small" 
                    onClick={() => handleSend(undefined)}
                    disabled={isLoading}
                    startIcon={<RefreshIcon />}
                    sx={{ mr: 1 }}
                  >
                    Regenerate
                  </Button>
                </Tooltip>
                <Tooltip title="Copy to clipboard">
                  <IconButton 
                    onClick={() => {
                      navigator.clipboard.writeText(output);
                      setSnackbar({ open: true, message: 'Copied to clipboard!', severity: 'success' });
                    }}
                    size="small"
                  >
                    <ContentCopyIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Download as text">
                  <IconButton onClick={() => handleExport('txt')} size="small">
                    <DescriptionIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Download as PDF">
                  <IconButton onClick={() => handleExport('pdf')} size="small">
                    <PictureAsPdfIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Download as audio">
                  <IconButton onClick={() => handleExport('mp3')} size="small">
                    <AudioFileIcon />
                  </IconButton>
                </Tooltip>
              </Box>
            </Box>
            <Divider sx={{ mb: 2 }} />
            <Typography variant="body1" component="div">
              {output || 'Your generated story will appear here...'}
              <div ref={outputEndRef} />
            </Typography>
            
            {output && (
              <Box mt={3} pt={2} borderTop="1px solid #eee">
                <Typography variant="subtitle2" color="textSecondary" gutterBottom>
                  Make Changes
                </Typography>
                <TextField
                  fullWidth
                  multiline
                  rows={2}
                  variant="outlined"
                  placeholder="What would you like to change or add?"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && handleSend()}
                  disabled={isLoading}
                  sx={{ mb: 1 }}
                />
                <Box display="flex" justifyContent="flex-end" gap={1}>
                  <Button 
                    variant="outlined" 
                    size="small"
                    onClick={() => setInput('')}
                  >
                    Clear
                  </Button>
                  <Button 
                    variant="contained" 
                    size="small"
                    onClick={handleSend}
                    disabled={isLoading || !input.trim()}
                    endIcon={<SendIcon />}
                  >
                    {isLoading ? 'Updating...' : 'Update'}
                  </Button>
                </Box>
              </Box>
            )}
          </OutputPaper>
        </Box>
        
        {/* Input Section */}
        <InputPaper elevation={0}>
          <Box mb={2}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6} md={4}>
                <FormControl fullWidth size="small">
                  <InputLabel>Genre</InputLabel>
                  <Select
                    value={selectedGenre}
                    onChange={(e) => setSelectedGenre(e.target.value as Genre)}
                    label="Genre"
                  >
                    {GENRES.map((genre) => (
                      <MenuItem key={genre} value={genre}>{genre}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
            
            <TextField
              fullWidth
              multiline
              rows={4}
              variant="outlined"
              placeholder={
                imageAnalysis.description 
                  ? `Describe what you want to do with this image (e.g., "Write a story about...")`
                  : `Enter your story prompt or idea (e.g., "A sci-fi story about time travel in 300 words")...`
              }
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && handleSend()}
              disabled={isLoading}
              sx={{ mb: 2 }}
            />
          
          </Box>
          <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
            <Box display="flex" gap={1} flexWrap="wrap" alignItems="center">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0])}
                ref={fileInputRef}
                style={{ display: 'none' }}
              />
              <Button
                variant="outlined"
                startIcon={<ImageIcon />}
                onClick={() => fileInputRef.current?.click()}
                size="small"
                disabled={imageAnalysis.isLoading}
              >
                {uploadedImage ? 'Change Image' : 'Add Image'}
              </Button>
              
              {uploadedImage && (
                <Box display="flex" alignItems="center" gap={1}>
                  <Chip
                    label={uploadedImage.name}
                    onDelete={() => {
                      setUploadedImage(null);
                      setImageAnalysis({ description: '', isLoading: false, error: null });
                    }}
                    size="small"
                    sx={{ maxWidth: '150px' }}
                  />
                  {imageAnalysis.isLoading && (
                    <CircularProgress size={20} />
                  )}
                </Box>
              )}
              
              {imageAnalysis.error && (
                <Typography variant="caption" color="error">
                  {imageAnalysis.error}
                </Typography>
              )}
            </Box>
            
            <Box display="flex" gap={1}>
              <Button
                variant="outlined"
                color="secondary"
                onClick={openProfessionalMode}
                size="small"
                sx={{ whiteSpace: 'nowrap' }}
              >
                Professional Mode
              </Button>
              <Button
                variant="contained"
                color="primary"
                onClick={() => handleSend()}
                disabled={isLoading || !input.trim()}
                endIcon={<SendIcon />}
                size="small"
                sx={{ whiteSpace: 'nowrap' }}
              >
                {isLoading ? 'Generating...' : 'Generate'}
              </Button>
            </Box>
          </Box>
        </InputPaper>
        
        <Box mt={2} textAlign="center">
          <Typography variant="caption" color="textSecondary">
            Powered by AI - Generate creative stories with ease
          </Typography>
        </Box>

        {/* Export Dialog */}
        <Dialog open={exportDialogOpen} onClose={() => setExportDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Export Story</DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              {EXPORT_OPTIONS.map((option) => (
                <Grid item xs={6} sm={3} key={option.value}>
                  <Paper 
                    elevation={0}
                    sx={{
                      p: 2,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      cursor: 'pointer',
                      border: '1px solid #ddd',
                      borderRadius: 1,
                      '&:hover': {
                        borderColor: 'primary.main',
                        bgcolor: 'action.hover'
                      }
                    }}
                    onClick={() => {
                      handleExport(option.value);
                      setExportDialogOpen(false);
                    }}
                  >
                    <Box sx={{ color: 'primary.main', mb: 1 }}>
                      {option.icon}
                    </Box>
                    <Typography variant="body2">{option.label}</Typography>
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setExportDialogOpen(false)}>Cancel</Button>
          </DialogActions>
        </Dialog>

        {/* Snackbar for notifications */}
        <Snackbar 
          open={snackbar.open} 
          autoHideDuration={3000} 
          onClose={handleCloseSnackbar}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Alert onClose={handleCloseSnackbar} severity={snackbar.severity}>
            {snackbar.message}
          </Alert>
        </Snackbar>
      </MainContent>
    </Box>
  );
};

export default StoryGenerator;
