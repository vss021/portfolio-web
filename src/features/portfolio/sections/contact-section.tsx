import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { z } from "zod";

import { getErrorMessage } from "@/shared/api/errors";
import { FormField } from "@/shared/components/form-field";
import { Section } from "@/shared/components/layout";
import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";

import { type PublicProfile, useSendMessageMutation } from "../api";

const schema = z.object({
  senderName: z.string().trim().min(2, "Please enter your name.").max(100),
  senderEmail: z.union([z.literal(""), z.email("Enter a valid email.")]),
  subject: z.string().trim().min(2, "Please add a subject.").max(200),
  message: z.string().trim().min(2, "Please write a message.").max(5000),
});
type Values = z.infer<typeof schema>;

export const ContactSection = ({ profile }: { profile?: PublicProfile | undefined }) => {
  const [send, { isLoading }] = useSendMessageMutation();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { senderName: "", senderEmail: "", subject: "", message: "" },
  });

  const onSubmit = handleSubmit(async ({ senderEmail, ...values }) => {
    try {
      await send({ ...values, ...(senderEmail && { senderEmail }) }).unwrap();
      toast.success("Message sent. Thank you!");
      reset();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  });

  return (
    <Section
      id="contact"
      eyebrow="Contact"
      title="Let's work together"
      description="Have a project in mind or just want to say hi? Send a message and I'll get back to you."
    >
      <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-4 text-muted-foreground">
          <p>I usually reply within a day or two.</p>
          {profile?.contactEmail && (
            <a
              href={`mailto:${profile.contactEmail}`}
              className="inline-flex items-center gap-2 font-medium text-foreground hover:text-primary"
            >
              <Mail className="h-4 w-4" /> {profile.contactEmail}
            </a>
          )}
        </div>
        <Card>
          <CardContent className="pt-6">
            <form onSubmit={(e) => void onSubmit(e)} className="grid gap-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Your name" htmlFor="senderName" error={errors.senderName?.message}>
                  <Input id="senderName" autoComplete="name" {...register("senderName")} />
                </FormField>
                <FormField label="Email (optional)" htmlFor="senderEmail" error={errors.senderEmail?.message}>
                  <Input id="senderEmail" type="email" autoComplete="email" {...register("senderEmail")} />
                </FormField>
              </div>
              <FormField label="Subject" htmlFor="subject" error={errors.subject?.message}>
                <Input id="subject" {...register("subject")} />
              </FormField>
              <FormField label="Message" htmlFor="message" error={errors.message?.message}>
                <Textarea id="message" rows={5} {...register("message")} />
              </FormField>
              <Button type="submit" loading={isLoading} className="justify-self-end">
                Send message
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </Section>
  );
};
