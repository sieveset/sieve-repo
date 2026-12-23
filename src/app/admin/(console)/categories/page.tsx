

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Loader2, PlusCircle, Trash2, Edit, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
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
} from "@/components/ui/alert-dialog"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { db } from '@/lib/firebase';
import { collection, onSnapshot, doc, addDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';


interface Subcategory {
    name: string;
    skills: string[];
}

interface Category {
    id: string;
    name: string;
    subcategories: Subcategory[];
}

export default function AdminCategoriesPage() {
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const { toast } = useToast();
    
    // State for main category dialog
    const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');
    
    // State for editing main category
    const [isEditCategoryDialogOpen, setIsEditCategoryDialogOpen] = useState(false);
    const [categoryToEdit, setCategoryToEdit] = useState<Category | null>(null);
    const [editedCategoryName, setEditedCategoryName] = useState('');

    // State for subcategory dialog (add & edit)
    const [isSubcategoryDialogOpen, setIsSubcategoryDialogOpen] = useState(false);
    const [currentCategory, setCurrentCategory] = useState<Category | null>(null);
    const [currentSubcategory, setCurrentSubcategory] = useState<Subcategory | null>(null);
    const [isEditingSubcategory, setIsEditingSubcategory] = useState(false);
    
    const [subcategoryName, setSubcategoryName] = useState('');
    const [subcategorySkills, setSubcategorySkills] = useState<string[]>([]);
    const [currentSkill, setCurrentSkill] = useState('');


    useEffect(() => {
        setLoading(true);
        const categoriesCollection = collection(db, 'categories');
        const unsubscribe = onSnapshot(categoriesCollection, (snapshot) => {
            const categoriesData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as Category));
            setCategories(categoriesData);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching categories:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to fetch categories.' });
            setLoading(false);
        });
        return () => unsubscribe();
    }, [toast]);
    
    const handleAddCategory = async () => {
        if (!newCategoryName.trim()) return;
        try {
            await addDoc(collection(db, 'categories'), {
                name: newCategoryName,
                subcategories: []
            });
            toast({ title: 'Success', description: 'New category added.' });
            setNewCategoryName('');
            setIsCategoryDialogOpen(false);
        } catch (error) {
            console.error("Error adding category:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to add category.' });
        }
    };
    
    const handleOpenEditCategoryDialog = (category: Category) => {
        setCategoryToEdit(category);
        setEditedCategoryName(category.name);
        setIsEditCategoryDialogOpen(true);
    };

    const handleUpdateCategory = async () => {
        if (!categoryToEdit || !editedCategoryName.trim()) return;
        try {
            const categoryRef = doc(db, 'categories', categoryToEdit.id);
            await updateDoc(categoryRef, { name: editedCategoryName });
            toast({ title: 'Success', description: 'Category name updated.' });
            setIsEditCategoryDialogOpen(false);
            setCategoryToEdit(null);
            setEditedCategoryName('');
        } catch (error) {
            console.error("Error updating category:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to update category name.' });
        }
    };
    
    const handleDeleteCategory = async (categoryId: string) => {
         try {
            await deleteDoc(doc(db, 'categories', categoryId));
            toast({ title: 'Success', description: 'Category removed.' });
        } catch (error) {
            console.error("Error removing category:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to remove category.' });
        }
    };

    const handleOpenAddSubcategoryDialog = (category: Category) => {
        setCurrentCategory(category);
        setCurrentSubcategory(null);
        setIsEditingSubcategory(false);
        setSubcategoryName('');
        setSubcategorySkills([]);
        setCurrentSkill('');
        setIsSubcategoryDialogOpen(true);
    };

    const handleOpenEditSubcategoryDialog = (category: Category, subcategory: Subcategory) => {
        setCurrentCategory(category);
        setCurrentSubcategory(subcategory);
        setIsEditingSubcategory(true);
        setSubcategoryName(subcategory.name);
        setSubcategorySkills([...subcategory.skills]);
        setCurrentSkill('');
        setIsSubcategoryDialogOpen(true);
    };


    const handleAddSkillToSubcategory = () => {
        if (currentSkill.trim() && !subcategorySkills.includes(currentSkill.trim())) {
            setSubcategorySkills([...subcategorySkills, currentSkill.trim()]);
            setCurrentSkill('');
        }
    };

    const handleRemoveSkillFromSubcategory = (skillToRemove: string) => {
        setSubcategorySkills(subcategorySkills.filter(skill => skill !== skillToRemove));
    };
    
    const handleSaveSubcategory = async () => {
        if (!subcategoryName.trim() || !currentCategory) return;
        
        let updatedSubcategories: Subcategory[];

        if (isEditingSubcategory && currentSubcategory) {
            // Update existing subcategory
            updatedSubcategories = currentCategory.subcategories.map(sub => 
                sub.name === currentSubcategory.name 
                    ? { name: subcategoryName, skills: subcategorySkills } 
                    : sub
            );
        } else {
            // Add new subcategory
             if (currentCategory.subcategories.some(sub => sub.name === subcategoryName)) {
                toast({ variant: 'destructive', title: 'Error', description: 'This subcategory name already exists.' });
                return;
            }
            const newSubcategory: Subcategory = { name: subcategoryName, skills: subcategorySkills };
            updatedSubcategories = [...currentCategory.subcategories, newSubcategory];
        }
        
        try {
            const categoryRef = doc(db, 'categories', currentCategory.id);
            await updateDoc(categoryRef, { subcategories: updatedSubcategories });
            toast({ title: 'Success', description: `Subcategory ${isEditingSubcategory ? 'updated' : 'added'}.` });
            setIsSubcategoryDialogOpen(false);
        } catch (error) {
             console.error("Error saving subcategory:", error);
             toast({ variant: 'destructive', title: 'Error', description: 'Failed to save subcategory.' });
        }
    };
    
    const handleDeleteSubcategory = async (category: Category, subcategoryName: string) => {
        const updatedSubcategories = category.subcategories.filter(sub => sub.name !== subcategoryName);
         try {
            const categoryRef = doc(db, 'categories', category.id);
            await updateDoc(categoryRef, { subcategories: updatedSubcategories });
            toast({ title: 'Success', description: 'Subcategory removed.' });
        } catch (error) {
             console.error("Error removing subcategory:", error);
             toast({ variant: 'destructive', title: 'Error', description: 'Failed to remove subcategory.' });
        }
    };

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-start">
                <div>
                    <h1 className="text-3xl font-bold font-headline">Category Management</h1>
                    <p className="text-muted-foreground">Manage service categories, subcategories, and associated skills.</p>
                </div>
                 <Dialog open={isCategoryDialogOpen} onOpenChange={setIsCategoryDialogOpen}>
                    <DialogTrigger asChild>
                        <Button>
                            <PlusCircle className="mr-2 h-4 w-4" /> Add New Category
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Add a New Main Category</DialogTitle>
                        </DialogHeader>
                        <div className="py-4">
                            <Label htmlFor="category-name">Category Name</Label>
                            <Input 
                                id="category-name" 
                                value={newCategoryName}
                                onChange={(e) => setNewCategoryName(e.target.value)}
                                placeholder="e.g., AI/ML & APP Development"
                            />
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setIsCategoryDialogOpen(false)}>Cancel</Button>
                            <Button onClick={handleAddCategory}>Add Category</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
            
            {loading ? (
                <div className="flex justify-center items-center h-48"><Loader2 className="h-8 w-8 animate-spin" /></div>
            ) : categories.length > 0 ? (
                <Accordion type="multiple" className="w-full space-y-4">
                    {categories.map((category) => (
                        <Card key={category.id}>
                            <AccordionItem value={category.id} className="border-b-0">
                                <div className="flex items-center p-6">
                                    <AccordionTrigger className="flex-grow p-0 hover:no-underline">
                                        <CardTitle>{category.name}</CardTitle>
                                    </AccordionTrigger>
                                    <div className="flex items-center">
                                        <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground h-8 w-8" onClick={() => handleOpenEditCategoryDialog(category)}>
                                            <Edit className="h-4 w-4" />
                                        </Button>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive h-8 w-8">
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        This will permanently delete the "{category.name}" category and all of its subcategories. This action cannot be undone.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDeleteCategory(category.id)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                                </div>
                                <AccordionContent className="px-6 pb-6">
                                    <div className="space-y-4">
                                        {category.subcategories.length > 0 ? category.subcategories.map(sub => (
                                            <div key={sub.name} className="p-4 border rounded-md">
                                                <div className="flex justify-between items-center mb-2">
                                                    <h4 className="font-semibold">{sub.name}</h4>
                                                    <div className="flex items-center">
                                                        <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground h-7 w-7" onClick={() => handleOpenEditSubcategoryDialog(category, sub)}>
                                                            <Edit className="h-4 w-4" />
                                                        </Button>
                                                         <AlertDialog>
                                                            <AlertDialogTrigger asChild>
                                                                <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive h-7 w-7">
                                                                    <Trash2 className="h-4 w-4" />
                                                                </Button>
                                                            </AlertDialogTrigger>
                                                            <AlertDialogContent>
                                                                <AlertDialogHeader>
                                                                    <AlertDialogTitle>Delete Subcategory?</AlertDialogTitle>
                                                                    <AlertDialogDescription>
                                                                        Are you sure you want to delete the "{sub.name}" subcategory? This action cannot be undone.
                                                                    </AlertDialogDescription>
                                                                </AlertDialogHeader>
                                                                <AlertDialogFooter>
                                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                    <AlertDialogAction onClick={() => handleDeleteSubcategory(category, sub.name)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
                                                                </AlertDialogFooter>
                                                            </AlertDialogContent>
                                                        </AlertDialog>
                                                    </div>
                                                </div>
                                                <div className="flex flex-wrap gap-2">
                                                    {sub.skills.map(skill => <Badge key={skill} variant="secondary">{skill}</Badge>)}
                                                </div>
                                            </div>
                                        )) : (
                                            <p className="text-sm text-muted-foreground text-center py-4">No subcategories yet.</p>
                                        )}
                                        <Button variant="outline" size="sm" onClick={() => handleOpenAddSubcategoryDialog(category)}>
                                            <PlusCircle className="mr-2 h-4 w-4" /> Add Subcategory
                                        </Button>
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        </Card>
                    ))}
                </Accordion>
            ) : (
                 <Card className="text-center">
                    <CardContent className="p-12">
                        <p className="text-muted-foreground">No categories found. Add your first category to get started.</p>
                    </CardContent>
                 </Card>
            )}
            
            <Dialog open={isSubcategoryDialogOpen} onOpenChange={setIsSubcategoryDialogOpen}>
                <DialogContent className="sm:max-w-[600px]">
                    <DialogHeader>
                        <DialogTitle>{isEditingSubcategory ? 'Edit' : 'Add'} Subcategory to "{currentCategory?.name}"</DialogTitle>
                        <DialogDescription>Define a new subcategory and its associated skills.</DialogDescription>
                    </DialogHeader>
                    <div className="py-4 space-y-6">
                        <div className="space-y-2">
                            <Label htmlFor="subcategory-name">Subcategory Name</Label>
                            <Input 
                                id="subcategory-name" 
                                value={subcategoryName}
                                onChange={(e) => setSubcategoryName(e.target.value)}
                                placeholder="e.g., Frontend Development"
                            />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="skill-input">Associated Skills</Label>
                            <div className="flex gap-2">
                                <Input 
                                    id="skill-input" 
                                    value={currentSkill}
                                    onChange={(e) => setCurrentSkill(e.target.value)}
                                    placeholder="e.g., React"
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleAddSkillToSubcategory();
                                        }
                                    }}
                                />
                                <Button onClick={handleAddSkillToSubcategory}>Add</Button>
                            </div>
                            <div className="flex flex-wrap gap-2 mt-2 p-2 border rounded-md min-h-[4rem] bg-muted/50">
                                {subcategorySkills.map(skill => (
                                    <Badge key={skill} variant="default" className="flex items-center gap-1">
                                        {skill}
                                        <button onClick={() => handleRemoveSkillFromSubcategory(skill)} className="rounded-full hover:bg-white/20">
                                            <X className="h-3 w-3"/>
                                        </button>
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsSubcategoryDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handleSaveSubcategory}>Save Subcategory</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            
             <Dialog open={isEditCategoryDialogOpen} onOpenChange={setIsEditCategoryDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit Main Category</DialogTitle>
                    </DialogHeader>
                    <div className="py-4">
                        <Label htmlFor="edit-category-name">Category Name</Label>
                        <Input 
                            id="edit-category-name" 
                            value={editedCategoryName}
                            onChange={(e) => setEditedCategoryName(e.target.value)}
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsEditCategoryDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handleUpdateCategory}>Save Changes</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

        </div>
    );
}
