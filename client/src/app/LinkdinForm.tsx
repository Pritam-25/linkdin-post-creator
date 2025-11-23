"use client"

import { LinkedInFormSchema } from "@/lib/schema";
import * as React from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, Controller } from "react-hook-form";
import { toast } from "sonner"
import {
  FileUpload,
  FileUploadDropzone,
  FileUploadItem,
  FileUploadItemDelete,
  FileUploadItemMetadata,
  FileUploadItemPreview,
  FileUploadList,
  FileUploadTrigger,
} from "@/components/ui/file-upload";
import { Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea";


export default function LinkdinFormGenerator() {

  const form = useForm({
    resolver: zodResolver(LinkedInFormSchema),
    defaultValues: {
      inputType: "text",
      content: "",
      tone: "engaging",
      length: "medium",
      instruction: "",
    },
  });

  const [files, setFiles] = React.useState<File[]>([]);
  const [result, setResult] = React.useState<any>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  // When inputType is 'document', derive content from file names for now (could be OCR later)
  React.useEffect(() => {
    const inputType = form.getValues("inputType");
    if (inputType === "document") {
      const names = files.map(f => f.name).join(", ");
      form.setValue("content", names ? `Uploaded files: ${names}` : "");
    }
  }, [files, form]);

  const onFileValidate = React.useCallback(
    (file: File): string | null => {
      // Max files allowed = 2
      if (files.length >= 2) {
        return "You can only upload up to 2 files";
      }

      // Allowed file types: images + pdf
      const isImage = file.type.startsWith("image/");
      const isPdf = file.type === "application/pdf";

      if (!isImage && !isPdf) {
        return "Only image files or PDF files are allowed";
      }

      // Max size = 100MB
      const MAX_SIZE = 100 * 1024 * 1024; // 100MB

      if (file.size > MAX_SIZE) {
        return `File size must be less than ${MAX_SIZE / (1024 * 1024)}MB`;
      }

      return null;
    },
    [files]
  );

  const onFileReject = React.useCallback((file: File, message: string) => {
    toast(message, {
      description: `"${file.name.length > 20 ? `${file.name.slice(0, 20)}...` : file.name}" has been rejected`,
    });
  }, []);


  async function onSubmit(data: z.infer<typeof LinkedInFormSchema>) {
    // Do something with the form values.
    try {
      const formdata = new FormData();
      formdata.append("inputType", data.inputType);
      formdata.append("content", data.content);
      formdata.append("tone", data.tone);
      formdata.append("length", data.length);

      // upload only one file for now
      if (files.length > 0) {
        formdata.append("file", files[0]);
      }

      setErrorMsg(null);
      setResult(null);
      const response = await fetch("http://localhost:4000/upload-pdf", {
        method: "POST",
        body: formdata,
      });

      if (!response.ok) {
        throw new Error("Failed to generate LinkedIn post");
      }

      const json = await response.json();
      if (json.status !== "success") {
        setErrorMsg(json.detail || "Unknown error");
        toast("Upload failed", { description: json.detail || "Error" });
        return;
      }
      setResult(json);
      toast("Uploaded & embedded", { description: `${json.chunks} chunks from ${json.filename}` });
    } catch (error) {
      console.error(error);
      toast("Upload failed", { description: (error as Error).message });
      setErrorMsg((error as Error).message);
    }
  }


  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card className="w-full sm:max-w-md">
        <CardHeader>
          <CardTitle>LinkedIn Post Generator</CardTitle>
          <CardDescription>
            Provide text, a link, a YouTube URL, or upload a document. Choose style & we'll craft a polished LinkedIn post.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form id="form-rhf-demo" onSubmit={form.handleSubmit(onSubmit)}>
            <FieldGroup>
              {/* Controller for selecting input type */}
              <Controller
                name="inputType"
                control={form.control}
                render={({ field }) => (
                  <Tabs value={field.value} onValueChange={field.onChange} className="w-[400px]">
                    <TabsList>
                      <TabsTrigger value="text">Text</TabsTrigger>
                      <TabsTrigger value="url">Url</TabsTrigger>
                      <TabsTrigger value="youtube">Youtube</TabsTrigger>
                      <TabsTrigger value="document">Document</TabsTrigger>
                    </TabsList>
                    <TabsContent value="text">
                      <Card>
                        <CardHeader>
                          <CardTitle>Text</CardTitle>
                          <CardDescription>Enter the raw text to transform.</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <Controller
                            name="content"
                            control={form.control}
                            render={({ field: contentField, fieldState }) => (
                              <Textarea
                                {...contentField}
                                id="content-text"
                                aria-invalid={fieldState.invalid}
                                placeholder="Paste or type the article text here..."
                                rows={6}
                              />
                            )}
                          />
                        </CardContent>
                      </Card>
                    </TabsContent>
                    <TabsContent value="url">
                      <Card>
                        <CardHeader>
                          <CardTitle>URL</CardTitle>
                          <CardDescription>Provide a link to an article or webpage.</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <Controller
                            name="content"
                            control={form.control}
                            render={({ field: contentField, fieldState }) => (
                              <Textarea
                                {...contentField}
                                id="content-url"
                                aria-invalid={fieldState.invalid}
                                placeholder="https://example.com/article"
                                rows={3}
                              />
                            )}
                          />
                        </CardContent>
                      </Card>
                    </TabsContent>
                    <TabsContent value="youtube">
                      <Card>
                        <CardHeader>
                          <CardTitle>YouTube</CardTitle>
                          <CardDescription>Paste a full YouTube video URL.</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <Controller
                            name="content"
                            control={form.control}
                            render={({ field: contentField, fieldState }) => (
                              <Textarea
                                {...contentField}
                                id="content-youtube"
                                aria-invalid={fieldState.invalid}
                                placeholder="https://www.youtube.com/watch?v=..."
                                rows={3}
                              />
                            )}
                          />
                        </CardContent>
                      </Card>
                    </TabsContent>
                    <TabsContent value="document">
                      <Card>
                        <CardHeader>
                          <CardTitle>Document</CardTitle>
                          <CardDescription>Upload up to 2 files (images or PDF).</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <FileUpload
                            value={files}
                            onValueChange={setFiles}
                            onFileValidate={onFileValidate}
                            onFileReject={onFileReject}
                            accept="image/*,application/pdf"
                            maxFiles={2}
                            className="w-full max-w-md"
                            multiple
                          >
                            <FileUploadDropzone>
                              <div className="flex flex-col items-center gap-1">
                                <div className="flex items-center justify-center rounded-full border p-2.5">
                                  <Upload className="size-6 text-muted-foreground" />
                                </div>
                                <p className="font-medium text-sm">Drag & drop files here</p>
                                <p className="text-muted-foreground text-xs">Or click to browse (max  100MB)</p>
                              </div>
                              <FileUploadTrigger asChild>
                                <Button variant="outline" size="sm" className="mt-2 w-fit">Browse files</Button>
                              </FileUploadTrigger>
                            </FileUploadDropzone>
                            <FileUploadList>
                              {files.map((file) => (
                                <FileUploadItem key={file.name} value={file}>
                                  <FileUploadItemPreview />
                                  <FileUploadItemMetadata />
                                  <FileUploadItemDelete asChild>
                                    <Button variant="ghost" size="icon" className="size-7">
                                      <X />
                                    </Button>
                                  </FileUploadItemDelete>
                                </FileUploadItem>
                              ))}
                            </FileUploadList>
                          </FileUpload>
                        </CardContent>
                      </Card>
                    </TabsContent>
                  </Tabs>
                )}
              />


              {/* Tone selection */}
              <Controller
                name="tone"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Tone</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="w-[200px]">
                        <SelectValue placeholder="Select a tone" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectLabel>Content Tone</SelectLabel>
                          <SelectItem value="insightful">Insightful</SelectItem>
                          <SelectItem value="engaging">Engaging</SelectItem>
                          <SelectItem value="motivational">Motivational</SelectItem>
                          <SelectItem value="technical">Technical</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    <FieldDescription>
                      Choose the style you want the generated post to reflect.
                    </FieldDescription>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />


              {/* Length selection */}
              <Controller
                name="length"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Length</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="w-[200px]">
                        <SelectValue placeholder="Select a length" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectLabel>Post Length</SelectLabel>
                          <SelectItem value="short">Short</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="long">Long</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    <FieldDescription>
                      Pick approximate size; we'll adapt accordingly.
                    </FieldDescription>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />

              {/* Optional extra instruction */}
              <Controller
                name="instruction"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Additional Instruction (optional)</FieldLabel>
                    <Textarea
                      {...field}
                      id={field.name}
                      placeholder="Add any extra guidance (e.g. emphasize data, add CTA)"
                      rows={3}
                    />
                    <FieldDescription>
                      Supplement the generation with extra direction (max 500 chars).
                    </FieldDescription>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />

            </FieldGroup>
          </form>
        </CardContent>
        <CardFooter>
          <Field orientation="horizontal">
            <Button type="button" variant="outline" onClick={() => form.reset()}>
              Reset
            </Button>
            <Button type="submit" form="form-rhf-demo">
              Submit
            </Button>
          </Field>
        </CardFooter>
      </Card>
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Embedding Result</CardTitle>
          <CardDescription>Shows summary after PDF upload.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!result && !errorMsg && <p className="text-sm text-muted-foreground">No upload yet.</p>}
          {errorMsg && (
            <div className="text-sm text-red-600">Error: {errorMsg}</div>
          )}
          {result && (
            <div className="space-y-2 text-sm">
              <p><strong>File:</strong> {result.filename}</p>
              <p><strong>Chunks:</strong> {result.chunks}</p>
              {result.preview && result.preview.length > 0 && (
                <div>
                  <p className="font-medium">First chunk preview:</p>
                  <pre className="whitespace-pre-wrap bg-muted p-2 rounded max-h-48 overflow-auto text-xs">{result.preview[0]}</pre>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}