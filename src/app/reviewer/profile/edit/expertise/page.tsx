
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Check, Loader2, ChevronRight, Save } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { auth, db } from '@/lib/firebase';
import { collection, onSnapshot, doc, getDoc, updateDoc } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { onAuthStateChanged, User } from 'firebase/auth';

interface ServiceCategory {
    id: string;
    name: string;
    subcategories: { name: string; skills: string[] }[];
}

type ServiceOfferings = {
  [key: string]: string[];
};

export default function EditExpertisePage() {
    const [offerings, setOfferings] = useState<ServiceOfferings>({});
    const [initialOfferings, setInitialOfferings] = useState<ServiceOfferings>({});
    const [searchTerm, setSearchTerm] = useState('');
    const [serviceData, setServiceData] = useState<ServiceCategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState<ServiceCategory | null>(null);
    const [user, setUser] = useState<User | null>(null);
    const router = useRouter();
    const { toast } = useToast();

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
                const userDocRef = doc(db, 'users', currentUser.uid);
                getDoc(userDocRef).then(docSnap => {
                    if (docSnap.exists()) {
                        const userData = docSnap.data();
                        setOfferings(userData.serviceOfferings || {});
                        setInitialOfferings(userData.serviceOfferings || {});
                    }
                });
            } else {
                router.push('/login');
            }
        });
        return () => unsubscribeAuth();
    }, [router]);

    useEffect(() => {
        setLoading(true);
        const categoriesCollection = collection(db, 'categories');
        const unsubscribe = onSnapshot(categoriesCollection, (snapshot) => {
            const categoriesData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as ServiceCategory));
            setServiceData(categoriesData);
            if (categoriesData.length > 0 && !selectedCategory) {
                setSelectedCategory(categoriesData[0]);
            }
            setLoading(false);
        }, (error) => {
            console.error("Error fetching categories:", error);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const filteredServiceData = serviceData.filter(category =>
        category.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    useEffect(() => {
        if (filteredServiceData.length > 0) {
           const currentSelectedExists = filteredServiceData.some(c => c.id === selectedCategory?.id);
           if (!currentSelectedExists) {
               setSelectedCategory(filteredServiceData[0]);
           }
        } else {
            setSelectedCategory(null);
        }
    }, [searchTerm, filteredServiceData, selectedCategory]);


    const handleSpecializationChange = (categoryName: string, specialization: string, checked: boolean) => {
        const currentSpecializations = offerings[categoryName] || [];
        const newSpecializations = checked
            ? [...currentSpecializations, specialization]
            : currentSpecializations.filter(s => s !== specialization);
        
        setOfferings({ ...offerings, [categoryName]: newSpecializations });
    };

    const handleSaveChanges = async () => {
        if (!user) {
            toast({ variant: 'destructive', title: 'Error', description: 'You are not logged in.' });
            return;
        }
        setSaving(true);
        try {
            const userDocRef = doc(db, 'users', user.uid);
            await updateDoc(userDocRef, { serviceOfferings: offerings });
            toast({ title: 'Success', description: 'Your areas of expertise have been updated.' });
            router.back();
        } catch (error) {
            console.error("Error updating expertise:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to update your expertise.' });
        } finally {
            setSaving(false);
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-3xl font-headline">Edit Your Areas of Expertise</CardTitle>
                <CardDescription>
                    Select the services you can competently review. This determines which review jobs are recommended to you.
                </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-8">
                 {loading ? (
                    <div className="md:col-span-3 flex justify-center items-center h-48"><Loader2 className="h-8 w-8 animate-spin" /></div>
                ) : (
                <>
                <div className="md:col-span-1 border-r pr-6">
                    <Input 
                        placeholder="Search for services" 
                        className="mb-4"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <div className="space-y-1">
                        {filteredServiceData.map((category) => (
                            <Button
                                key={category.id}
                                variant="ghost"
                                className={cn("w-full justify-between", { "bg-accent/10 text-accent": selectedCategory?.id === category.id })}
                                onClick={() => setSelectedCategory(category)}
                            >
                                {category.name}
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        ))}
                    </div>
                </div>
                <div className="md:col-span-2">
                    {selectedCategory ? (
                        <>
                            <h3 className="font-semibold mb-4">{selectedCategory.name}</h3>
                            <div className="space-y-3">
                                {selectedCategory.subcategories.map((spec) => (
                                    <div key={spec.name} className="flex items-center space-x-2">
                                        <Checkbox 
                                            id={`${selectedCategory.name}-${spec.name}`}
                                            checked={(offerings[selectedCategory.name] || []).includes(spec.name)}
                                            onCheckedChange={(checked) => handleSpecializationChange(selectedCategory.name, spec.name, checked as boolean)}
                                        />
                                        <label
                                            htmlFor={`${selectedCategory.name}-${spec.name}`}
                                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                        >
                                            {spec.name}
                                        </label>
                                    </div>
                                ))}
                            </div>
                        </>
                    ) : (
                        <div className="flex items-center justify-center h-full">
                            <p className="text-muted-foreground">No services found.</p>
                        </div>
                    )}
                </div>
                </>
                )}
            </CardContent>
            <CardHeader>
                 <div className="flex justify-between p-6 border-t">
                    <Button onClick={() => router.back()} variant="outline">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back
                    </Button>
                    <Button onClick={handleSaveChanges} disabled={saving || loading}>
                        {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                         Save Changes
                    </Button>
                </div>
            </CardHeader>
        </Card>
    );
};
