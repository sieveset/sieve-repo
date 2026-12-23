'use client';

import { useState, useEffect, useRef, DragEvent } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2, PlusCircle, Edit, Trash2, Upload, Bold, Italic, List, ListOrdered, Heading, Quote, Code } from "lucide-react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, deleteDoc, orderBy, query } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from '@/lib/utils';
import Image from 'next/image';

interface Post {
    id: string;
    title: string;
    status: 'draft' | 'published';
    createdAt: any;
    content?: string;
    imageUrl?: string;
}

const emptyPost: Omit<Post, 'id' | 'createdAt'> = { title: '', content: '', status: 'draft' as const, imageUrl: '' };

export default function AdminBlogPage() {
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [currentPost, setCurrentPost] = useState<Partial<Post>>(emptyPost);
    const [isProcessing, setIsProcessing] = useState(false);
    const { toast } = useToast();

    const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
    const [coverImagePreview, setCoverImagePreview] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const applyFormatting = (prefix: string, suffix: string = '', defaultText: string = '') => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const currentContent = currentPost.content || '';

        const selectedText = currentContent.substring(start, end) || defaultText;
        const replacement = `${prefix}${selectedText}${suffix}`;

        const newContent = currentContent.substring(0, start) + replacement + currentContent.substring(end);
        setCurrentPost(p => ({ ...p, content: newContent }));

        setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(start + prefix.length, start + prefix.length + selectedText.length);
        }, 0);
    };

    useEffect(() => {
        setLoading(true);
        const postsQuery = query(collection(db, 'posts'), orderBy('createdAt', 'desc'));
        const unsubscribe = onSnapshot(postsQuery, (snapshot) => {
            const postsData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
            } as Post));
            setPosts(postsData);
            setLoading(false);
        }, (error) => {
            console.error('Error in live query:', error);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);
    
    const handleOpenDialog = (post?: Post) => {
        if (post) {
            setIsEditing(true);
            setCurrentPost(post);
            setCoverImagePreview(post.imageUrl || null);
        } else {
            setIsEditing(false);
            setCurrentPost(emptyPost);
            setCoverImagePreview(null);
        }
        setCoverImageFile(null);
        setIsDialogOpen(true);
    };

    const handleFileSelect = (file: File | null) => {
        if (!file) return;

        const MAX_SIZE_MB = 50;
        if (file.size > MAX_SIZE_MB * 1024 * 1024) {
            toast({ variant: 'destructive', title: 'File Too Large', description: `Please select an image smaller than ${MAX_SIZE_MB}MB.` });
            return;
        }

        if (file.type.startsWith('image/')) {
            setCoverImageFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setCoverImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        } else {
            toast({ variant: 'destructive', title: 'Invalid File', description: 'Please select an image file.' });
        }
    };

    const handleDragEvents = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') setIsDragging(true);
        else if (e.type === 'dragleave') setIsDragging(false);
    };

    const handleDrop = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleFileSelect(e.dataTransfer.files[0]);
            e.dataTransfer.clearData();
        }
    };

    const handleSaveChanges = async () => {
        if (!currentPost.title) {
            toast({ variant: 'destructive', title: 'Title is required' });
            return;
        }

        setIsProcessing(true);
        let imageUrl = currentPost.imageUrl || '';

        if (coverImageFile) {
            imageUrl = await new Promise((resolve) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result as string);
                reader.readAsDataURL(coverImageFile);
            });
        }

        const postData = {
            title: currentPost.title,
            content: currentPost.content,
            status: currentPost.status,
            imageUrl: imageUrl,
        };

        try {
            if (isEditing && currentPost.id) {
                const postRef = doc(db, 'posts', currentPost.id);
                await updateDoc(postRef, { ...postData, updatedAt: serverTimestamp() });
                toast({ title: 'Success', description: 'Insight updated.' });
            } else {
                await addDoc(collection(db, 'posts'), { ...postData, createdAt: serverTimestamp() });
                toast({ title: 'Success', description: 'New insight created.' });
            }
            setIsDialogOpen(false);
        } catch (error) {
            console.error("Error saving post:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to save post.' });
        } finally {
            setIsProcessing(false);
        }
    };
    
    const handleDeletePost = async (postId: string) => {
        try {
            await deleteDoc(doc(db, 'posts', postId));
            toast({ title: 'Success', description: 'Insight deleted.' });
        } catch (error) {
             console.error("Error deleting post:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to delete post.' });
        }
    };

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-start">
                <div>
                    <h1 className="text-3xl font-bold font-headline">Market Insight Management</h1>
                    <p className="text-muted-foreground">Create, edit, and manage your insights.</p>
                </div>
                <Button onClick={() => handleOpenDialog()}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Create New Post
                </Button>
            </div>
            
            <Card>
                <CardHeader>
                    <CardTitle>All Posts</CardTitle>
                    <CardDescription>A list of all insights on the platform.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Title</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Date Created</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-24 text-center">
                                        <Loader2 className="mx-auto h-8 w-8 animate-spin" />
                                    </TableCell>
                                </TableRow>
                            ) : posts.length > 0 ? (
                                posts.map((post) => (
                                    <TableRow key={post.id}>
                                        <TableCell className="font-medium">{post.title}</TableCell>
                                        <TableCell>
                                            <Badge variant={post.status === 'published' ? 'default' : 'secondary'} className="capitalize">{post.status}</Badge>
                                        </TableCell>
                                        <TableCell>
                                            {post.createdAt ? format(post.createdAt.toDate(), 'PPP') : 'N/A'}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(post)}>
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                             <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="text-destructive">
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                        <AlertDialogDescription>This will permanently delete the post "{post.title}".</AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleDeletePost(post.id)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-24 text-center">
                                        No posts found. Create your first post to get started.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="sm:max-w-[800px]">
                    <DialogHeader>
                        <DialogTitle>{isEditing ? 'Edit Post' : 'Create New Post'}</DialogTitle>
                    </DialogHeader>
                    <div className="py-4 space-y-6 max-h-[70vh] overflow-y-auto pr-4">
                        <div className="space-y-2">
                            <Label htmlFor="cover-image">Cover Image</Label>
                            <div 
                                className={cn("mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dashed rounded-md cursor-pointer", isDragging ? 'border-primary' : 'border-gray-300')}
                                onDragEnter={handleDragEvents}
                                onDragLeave={handleDragEvents}
                                onDragOver={handleDragEvents}
                                onDrop={handleDrop}
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <div className="space-y-1 text-center">
                                    {coverImagePreview ? (
                                        <Image src={coverImagePreview} alt="Cover preview" width={400} height={200} className="mx-auto rounded-md object-cover" />
                                    ) : (
                                        <>
                                            <Upload className="mx-auto h-12 w-12 text-gray-400" />
                                            <p className="text-sm text-gray-600">Drag & drop an image, or click to browse</p>
                                            <p className="text-xs text-gray-500">PNG, JPG, GIF up to 50MB</p>
                                        </>
                                    )}
                                </div>
                                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleFileSelect(e.target.files?.[0] || null)} />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="post-title">Title</Label>
                            <Input id="post-title" value={currentPost.title} onChange={(e) => setCurrentPost(p => ({...p, title: e.target.value}))} />
                        </div>
                        <div className="space-y-2">
                            <div className="flex justify-between items-center">
                                <Label htmlFor="post-content">Content</Label>
                                <div className="flex items-center gap-1 bg-muted p-1 rounded-md">
                                    <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0" title="Bold" onClick={() => applyFormatting('**', '**', 'bold text')}>
                                        <Bold className="h-4 w-4" />
                                    </Button>
                                    <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0" title="Italic" onClick={() => applyFormatting('*', '*', 'italic text')}>
                                        <Italic className="h-4 w-4" />
                                    </Button>
                                    <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0" title="Heading" onClick={() => applyFormatting('### ', '', 'Heading')}>
                                        <Heading className="h-4 w-4" />
                                    </Button>
                                    <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0" title="Bullet List" onClick={() => applyFormatting('- ', '', 'List item')}>
                                        <List className="h-4 w-4" />
                                    </Button>
                                    <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0" title="Numbered List" onClick={() => applyFormatting('1. ', '', 'List item')}>
                                        <ListOrdered className="h-4 w-4" />
                                    </Button>
                                    <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0" title="Quote" onClick={() => applyFormatting('> ', '', 'Quote')}>
                                        <Quote className="h-4 w-4" />
                                    </Button>
                                    <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0" title="Code" onClick={() => applyFormatting('`', '`', 'code')}>
                                        <Code className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                            <Textarea ref={textareaRef} id="post-content" value={currentPost.content} onChange={(e) => setCurrentPost(p => ({...p, content: e.target.value}))} rows={15} placeholder="Write your market insight content here using markdown formatting or the toolbar controls..." />
                        </div>
                         <div className="flex items-center space-x-2">
                            <Switch id="post-status" checked={currentPost.status === 'published'} onCheckedChange={(checked) => setCurrentPost(p => ({...p, status: checked ? 'published' : 'draft'}))} />
                            <Label htmlFor="post-status">Publish Post</Label>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handleSaveChanges} disabled={isProcessing}>
                            {isProcessing && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                            {isEditing ? 'Save Changes' : 'Create Post'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}