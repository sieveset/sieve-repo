'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, MessageSquareQuote, ShieldAlert, Cookie, Scale } from "lucide-react";
import Link from "next/link";

const contentTypes = [
  {
    title: "Testimonials",
    description: "Manage user testimonials displayed on the platform.",
    href: "/admin/content/testimonials",
    icon: MessageSquareQuote,
    color: "text-primary",
    bg: "bg-primary/10"
  },
  {
    title: "Terms of Service",
    description: "Edit the platform's terms and conditions.",
    href: "/admin/content/terms-of-service",
    icon: Scale,
    color: "text-purple-500",
    bg: "bg-purple-50"
  },
  {
    title: "Privacy Policy",
    description: "Update the privacy policy and data protection terms.",
    href: "/admin/content/privacy-policy",
    icon: ShieldAlert,
    color: "text-red-500",
    bg: "bg-red-50"
  },
  {
    title: "Cookies Policy",
    description: "Manage information about how cookies are used.",
    href: "/admin/content/cookies-policy",
    icon: Cookie,
    color: "text-orange-500",
    bg: "bg-orange-50"
  }
];

export default function ContentManagementPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Content Management</h1>
        <p className="text-muted-foreground">Manage legal documents and platform testimonials.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {contentTypes.map((type) => (
          <Link key={type.href} href={type.href}>
            <Card className="h-full hover:shadow-md transition-shadow cursor-pointer group">
              <CardHeader>
                <div className={`${type.bg} ${type.color} w-12 h-12 rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                  <type.icon className="w-6 h-6" />
                </div>
                <CardTitle>{type.title}</CardTitle>
                <CardDescription>{type.description}</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
