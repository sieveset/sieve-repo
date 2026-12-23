
'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';

// Define the shape of the job data
export interface JobData {
    id?: string;
    title: string;
    categories: {
        main: string;
        sub: string[];
    };
    skills: string[];
    scope: {
        size: string;
        description: string;
        duration: string;
    };
    budget: {
        type: string;
        from: string;
        to: string;
        fixedPrice: string;
    };
    description: string;
    attachment: File | null;
    attachmentName?: string | null;
}

// Define the shape of the context
interface JobPostingContextType {
    jobData: JobData;
    setJobData: React.Dispatch<React.SetStateAction<JobData>>;
    updateJobData: (updates: Partial<JobData>) => void;
    isEditMode: boolean;
}

// Create the context
const JobPostingContext = createContext<JobPostingContextType | undefined>(undefined);

export const initialJobData: JobData = {
    title: '',
    categories: { main: '', sub: [] },
    skills: [],
    scope: { size: '', description: '', duration: '' },
    budget: { type: 'range', from: '', to: '', fixedPrice: '' },
    description: '',
    attachment: null,
};

// Create the provider component
export const JobPostingProvider = ({ children }: { children: ReactNode }) => {
    const [jobData, setJobData] = useState<JobData>(initialJobData);

    const updateJobData = (updates: Partial<JobData>) => {
        setJobData(prevData => ({ ...prevData, ...updates }));
    };
    
    const isEditMode = !!jobData.id;

    return (
        <JobPostingContext.Provider value={{ jobData, setJobData, updateJobData, isEditMode }}>
            {children}
        </JobPostingContext.Provider>
    );
};

// Create a custom hook to use the context
export const useJobPosting = () => {
    const context = useContext(JobPostingContext);
    if (context === undefined) {
        throw new Error('useJobPosting must be used within a JobPostingProvider');
    }
    return context;
};
