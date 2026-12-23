'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, PlusCircle, Edit, Trash2, Save, Quote } from "lucide-react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from '@/components/ui/textarea';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, deleteDoc, orderBy, query } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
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

interface Testimonial {
    id: string;
    name: string;
    title: string;
    testimonial: string;
    avatar?: string;
    createdAt: any;
}

const emptyTestimonial: Omit<Testimonial, 'id' | 'createdAt'> = {
    name: '',
    title: '',
    testimonial: '',
    avatar: ''
};

export default function AdminTestimonialsPage() {
    const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
    const [loading, setLoading] = useState(true);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [currentTestimonial, setCurrentTestimonial] = useState<Partial<Testimonial>>(emptyTestimonial);
    const [isProcessing, setIsProcessing] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        setLoading(true);
        const q = query(collection(db, 'testimonials'), orderBy('createdAt', 'desc'));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const data = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
            } as Testimonial));
            setTestimonials(data);
            setLoading(false);
        }, (error) => {
            console.error('Error in live query:', error);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const handleOpenDialog = (testimonial?: Testimonial) => {
        if (testimonial) {
            setIsEditing(true);
            setCurrentTestimonial(testimonial);
        } else {
            setIsEditing(false);
            setCurrentTestimonial(emptyTestimonial);
        }
        setIsDialogOpen(true);
    };

    const handleSaveChanges = async () => {
        if (!currentTestimonial.name || !currentTestimonial.testimonial) {
            toast({ variant: 'destructive', title: 'Name and Testimonial are required' });
            return;
        }

        setIsProcessing(true);
        try {
            if (isEditing && currentTestimonial.id) {
                const ref = doc(db, 'testimonials', currentTestimonial.id);
                await updateDoc(ref, {
                    ...currentTestimonial,
                    updatedAt: serverTimestamp()
                });
                toast({ title: 'Success', description: 'Testimonial updated.' });
            } else {
                await addDoc(collection(db, 'testimonials'), {
                    ...currentTestimonial,
                    createdAt: serverTimestamp()
                });
                toast({ title: 'Success', description: 'New testimonial added.' });
            }
            setIsDialogOpen(false);
        } catch (error) {
            console.error("Error saving testimonial:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to save testimonial.' });
        } finally {
            setIsProcessing(false);
        }
    };

    const handleDelete = async (id: string) => {
        try {
            await deleteDoc(doc(db, 'testimonials', id));
            toast({ title: 'Success', description: 'Testimonial deleted.' });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to delete testimonial.' });
        }
    };

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-start">
                <div>
                    <h1 className="text-3xl font-bold font-headline">Testimonials</h1>
                    <p className="text-muted-foreground">Manage user testimonials displayed on the landing page.</p>
                </div>
                <Button onClick={() => handleOpenDialog()}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Add Testimonial
                </Button>
            </div>

            <Card>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="pl-6">User</TableHead>
                                <TableHead>Testimonial</TableHead>
                                <TableHead className="text-right pr-6">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={3} className="h-24 text-center">
                                        <Loader2 className="mx-auto h-8 w-8 animate-spin" />
                                    </TableCell>
                                </TableRow>
                            ) : testimonials.length > 0 ? (
                                testimonials.map((t) => (
                                    <TableRow key={t.id}>
                                        <TableCell className="pl-6">
                                            <div className="flex items-center gap-3">
                                                <Avatar>
                                                    <AvatarImage src={t.avatar} />
                                                    <AvatarFallback>{t.name.charAt(0)}</AvatarFallback>
                                                </Avatar>
                                                <div>
                                                    <p className="font-medium">{t.name}</p>
                                                    <p className="text-xs text-muted-foreground">{t.title}</p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="max-w-md">
                                            <p className="text-sm text-muted-foreground line-clamp-2">"{t.testimonial}"</p>
                                        </TableCell>
                                        <TableCell className="text-right pr-6">
                                            <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(t)}>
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
                                                        <AlertDialogDescription>This will permanently delete the testimonial from {t.name}.</AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleDelete(t.id)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={3} className="h-24 text-center">
                                        No testimonials found.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                        <DialogTitle>{isEditing ? 'Edit Testimonial' : 'Add New Testimonial'}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="name">Name</Label>
                                <Input id="name" value={currentTestimonial.name} onChange={(e) => setCurrentTestimonial(p => ({...p, name: e.target.value}))} placeholder="Sarah Johnson" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="title">Title / Role</Label>
                                <Input id="title" value={currentTestimonial.title} onChange={(e) => setCurrentTestimonial(p => ({...p, title: e.target.value}))} placeholder="CEO, TechCorp" />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="avatar">Avatar URL (Optional)</Label>
                            <Input id="avatar" value={currentTestimonial.avatar} onChange={(e) => setCurrentTestimonial(p => ({...p, avatar: e.target.value}))} placeholder="https://..." />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="testimonial">Testimonial</Label>
                            <Textarea id="testimonial" value={currentTestimonial.testimonial} onChange={(e) => setCurrentTestimonial(p => ({...p, testimonial: e.target.value}))} rows={5} placeholder="What did they say?" />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handleSaveChanges} disabled={isProcessing}>
                            {isProcessing ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Save className="mr-2 h-4 w-4" />}
                            Save Testimonial
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
