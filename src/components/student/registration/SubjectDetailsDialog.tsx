import { BookOpen, Check, CheckCircle2, Clock3, Layers3, Plus, UserRound } from "lucide-react";
import type { Course, CourseSubject } from "@/data/courseCatalog";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type SubjectSelection = {
  course: Course;
  subject: CourseSubject;
};

type SubjectDetailsDialogProps = {
  selection: SubjectSelection | null;
  inCart: boolean;
  onClose: () => void;
  onAddToCart: (course: Course, subject: CourseSubject) => void;
};

export function SubjectDetailsDialog({ selection, inCart, onClose, onAddToCart }: SubjectDetailsDialogProps) {
  return (
    <Dialog open={!!selection} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-5xl max-h-[92vh] overflow-y-auto p-0 gap-0 bg-card">
        {selection && (
          <>
            <div className="relative h-52 sm:h-64 overflow-hidden rounded-t-lg bg-muted">
              <img
                src={selection.subject.image}
                alt={selection.subject.imageAlt}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-foreground/50 via-transparent to-transparent" />
              <div className="absolute left-5 bottom-5 flex flex-wrap gap-2">
                <span className="rounded-full bg-card/95 px-3 py-1.5 text-xs font-semibold text-card-foreground shadow-soft">
                  ระดับชั้น ม.4
                </span>
                <span className="rounded-full bg-card/95 px-3 py-1.5 text-xs font-semibold text-card-foreground shadow-soft">
                  ทั้งหมด {selection.subject.lessons.length} EP
                </span>
              </div>
            </div>

            <div className="p-5 sm:p-7">
              <DialogHeader className="text-left space-y-3">
                <p className="text-sm font-medium text-primary">{selection.course.name}</p>
                <DialogTitle className="text-2xl sm:text-3xl text-foreground">{selection.subject.name}</DialogTitle>
                <DialogDescription className="text-sm sm:text-base leading-relaxed text-muted-foreground">
                  {selection.subject.shortDescription}
                </DialogDescription>
              </DialogHeader>

              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-2"><Layers3 className="h-4 w-4 text-primary" />{selection.subject.lessons.length} EP</span>
                <span className="inline-flex items-center gap-2"><Clock3 className="h-4 w-4 text-primary" />ประมาณ 45 นาทีต่อ EP</span>
                <span className="inline-flex items-center gap-2"><UserRound className="h-4 w-4 text-primary" />{selection.course.teacher}</span>
              </div>

              <Tabs defaultValue="details" className="mt-7">
                <TabsList className="grid h-auto w-full grid-cols-2 rounded-xl bg-muted/70 p-1">
                  <TabsTrigger value="details" className="rounded-lg py-2.5 data-[state=active]:bg-card">
                    รายละเอียดวิชา
                  </TabsTrigger>
                  <TabsTrigger value="curriculum" className="rounded-lg py-2.5 data-[state=active]:bg-card">
                    เนื้อหาการสอน ({selection.subject.lessons.length} EP)
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="details" className="mt-6">
                  <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
                    <div className="space-y-6">
                      <section>
                        <h3 className="mb-3 flex items-center gap-2 text-lg font-bold text-foreground">
                          <BookOpen className="h-5 w-5 text-primary" />เกี่ยวกับรายวิชานี้
                        </h3>
                        <p className="leading-7 text-muted-foreground">{selection.subject.description}</p>
                      </section>
                      <section>
                        <h3 className="mb-3 text-lg font-bold text-foreground">สิ่งที่จะได้เรียนรู้</h3>
                        <ul className="space-y-3">
                          {selection.subject.outcomes.map((outcome) => (
                            <li key={outcome} className="flex items-start gap-3 text-sm leading-6 text-muted-foreground">
                              <span className="mt-0.5 rounded-full bg-success/10 p-1 text-success"><Check className="h-3.5 w-3.5" /></span>
                              {outcome}
                            </li>
                          ))}
                        </ul>
                      </section>
                      <section className="rounded-xl border border-border bg-muted/20 p-4">
                        <h3 className="mb-3 font-semibold text-foreground">รูปแบบการเรียนในคอร์สนี้</h3>
                        <div className="flex flex-wrap gap-2">
                          {selection.course.features.map((feature) => (
                            <span key={feature} className="rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground">{feature}</span>
                          ))}
                        </div>
                      </section>
                    </div>

                    <aside className="h-fit rounded-2xl border border-border bg-muted/20 p-5">
                      <h3 className="mb-4 font-bold text-foreground">ข้อมูลรายวิชา</h3>
                      <dl className="space-y-4 text-sm">
                        <div className="flex items-start justify-between gap-3"><dt className="text-muted-foreground">ระดับชั้น</dt><dd className="font-medium text-foreground">มัธยมศึกษาปีที่ 4</dd></div>
                        <div className="flex items-start justify-between gap-3"><dt className="text-muted-foreground">จำนวนเนื้อหา</dt><dd className="font-medium text-foreground">{selection.subject.lessons.length} EP</dd></div>
                        <div className="flex items-start justify-between gap-3"><dt className="text-muted-foreground">ระยะเวลาคอร์ส</dt><dd className="font-medium text-foreground">{selection.course.duration}</dd></div>
                        <div className="flex items-start justify-between gap-3"><dt className="text-muted-foreground">ผู้สอน</dt><dd className="text-right font-medium text-foreground">{selection.course.teacher}</dd></div>
                      </dl>
                    </aside>
                  </div>
                </TabsContent>

                <TabsContent value="curriculum" className="mt-6">
                  <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-foreground">เนื้อหาการสอนทั้งหมด</h3>
                      <p className="mt-1 text-sm text-muted-foreground">กดแต่ละ EP เพื่อดูหัวข้อย่อยและรายละเอียดการเรียน</p>
                    </div>
                    <span className="text-sm font-semibold text-primary">รวม {selection.subject.lessons.length} EP</span>
                  </div>
                  <Accordion type="multiple" defaultValue={["ep-1"]} className="space-y-3">
                    {selection.subject.lessons.map((lesson) => (
                      <AccordionItem key={lesson.ep} value={`ep-${lesson.ep}`} className="rounded-xl border border-border bg-card px-4">
                        <AccordionTrigger className="py-4 text-left hover:no-underline">
                          <span className="flex items-start gap-3 pr-3">
                            <span className="flex h-9 min-w-9 items-center justify-center rounded-lg bg-primary/15 px-2 text-xs font-bold text-foreground">EP {lesson.ep}</span>
                            <span className="pt-1.5 text-sm font-semibold leading-6 text-foreground sm:text-base">{lesson.title}</span>
                          </span>
                        </AccordionTrigger>
                        <AccordionContent className="pl-0 sm:pl-[60px]">
                          <p className="mb-3 leading-6 text-muted-foreground">{lesson.description}</p>
                          <ul className="space-y-2">
                            {lesson.topics.map((topic, index) => (
                              <li key={topic} className="flex items-start gap-2 text-sm text-muted-foreground">
                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                                <span>{lesson.ep}.{index + 1} {topic}</span>
                              </li>
                            ))}
                          </ul>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </TabsContent>
              </Tabs>
            </div>

            <div className="sticky bottom-0 flex flex-col gap-3 border-t border-border bg-card/95 p-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:px-7">
              <div>
                <p className="text-xs text-muted-foreground">สมาชิกรายเดือน</p>
                <p className="text-2xl font-bold text-primary">฿{selection.subject.price.toLocaleString()}<span className="text-sm font-semibold text-muted-foreground"> /เดือน</span></p>
              </div>
              <Button
                size="lg"
                variant={inCart ? "secondary" : "default"}
                disabled={inCart}
                onClick={() => onAddToCart(selection.course, selection.subject)}
              >
                {inCart ? <Check className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
                {inCart ? "อยู่ในตะกร้าแล้ว" : "สมัครสมาชิกวิชานี้"}
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
