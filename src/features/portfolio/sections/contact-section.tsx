import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { z } from "zod";

import { getErrorMessage } from "@/shared/api/errors";
import { FormField } from "@/shared/components/form-field";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";

import { useSendMessageMutation } from "../api";
import { SectionTitle } from "./section-title";

const schema = z.object({
  senderName: z.string().trim().min(2, "Please enter your name.").max(100),
  senderEmail: z.union([z.literal(""), z.email("Enter a valid email.")]),
  subject: z.string().trim().min(2, "Please add a subject.").max(200),
  message: z.string().trim().min(2, "Please write a message.").max(5000),
});
type Values = z.infer<typeof schema>;

export const ContactSection = () => {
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
    <section id="contact" aria-label="Contact" className="w-full">
      <SectionTitle>CONTACT ME</SectionTitle>
      <form onSubmit={(e) => void onSubmit(e)} className="grid gap-5" noValidate>
        <div className="grid gap-5 sm:grid-cols-2">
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
        <div className="flex justify-end">
          <Button type="submit" loading={isLoading} className="w-full sm:w-52">
            Send message
          </Button>
        </div>
      </form>
    </section>
  );
};
