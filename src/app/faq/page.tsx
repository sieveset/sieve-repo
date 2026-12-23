
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { PublicPageLayout } from "@/components/layout/public-page-layout";

const faqs = [
    {
        question: "What is Sieve?",
        answer: "Sieve is a platform that connects businesses with high-quality, vetted professionals for freelance, gig, and permanent roles. We use a merit-based, peer-controlled system to assess professionals accurately and objectively."
    },
    {
        question: "How is Sieve different from other freelance platforms?",
        answer: "Unlike conventional platforms that rely on subjective client reviews, Sieve uses peer review and statistical agreement analysis to differentiate the good from the excellent. This provides a more reliable and objective measure of professional capability."
    },
    {
        question: "What kind of jobs can I find on Sieve?",
        answer: "Sieve offers opportunities across a range of work types, including short-term gigs, specialized freelance contracts, and permanent roles."
    },
    {
        question: "How does Sieve vet professionals?",
        answer: "Professionals on Sieve are vetted through expert peer review and statistical agreement analysis. This creates a more reliable and objective way to evaluate professional quality."
    },
    {
        question: "Is there a fee for businesses to post a job?",
        answer: "Sieve offers various plans for businesses. Please contact us for detailed information on our pricing and plans."
    },
    {
        question: "How do I become a reviewer?",
        answer: "To become a reviewer on Sieve, you must have a proven track record of expertise in your field. After applying through the platform, your qualifications and experience will be evaluated. Once approved, you can earn rewards by reviewing and helping validate the capabilities of other professionals."
    },
    {
        question: "What are the benefits of using Sieve for businesses?",
        answer: "Sieve helps businesses assess talent more accurately, match the right professionals to the right roles faster, reduce hiring bias, and lower costs. Unlike traditional 5-star rating systems, which can be subjective and biased on both the client and professional side, Sieve introduces a more reliable, formalized, and systematic approach to talent evaluation."
    },
    {
        question: "How are payments handled on Sieve?",
        answer: "Sieve provides a secure payment system. Clients deposit funds into an escrow account when they hire a professional. These funds are released to the professional once the project milestones are met and approved, ensuring security for both parties."
    }
];


export default function FAQPage() {
  return (
    <PublicPageLayout>
      <div className="py-16 md:py-24 px-4">
        <div className="container mx-auto max-w-4xl">
            <h1 className="text-4xl md:text-5xl font-bold font-headline mb-4 text-center">Frequently Asked Questions</h1>
            <p className="text-center text-muted-foreground mb-12">Find answers to the most common questions about Sieve.</p>
            <Accordion type="single" collapsible className="w-full">
              {faqs.map((faq, index) => (
                <AccordionItem value={`item-${index}`} key={index}>
                  <AccordionTrigger className="text-left text-lg font-semibold hover:no-underline">{faq.question}</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
        </div>
      </div>
    </PublicPageLayout>
  );
}
