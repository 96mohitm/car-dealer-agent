import { useCallback, useState } from "react";
import { ImagePlus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createVehicle } from "@/api/client";
import { useToast } from "@/hooks/use-toast";

type AddVehicleDialogProps = {
  onCreated: () => void;
};

export function AddVehicleDialog({ onCreated }: AddVehicleDialogProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const [price, setPrice] = useState("");
  const [images, setImages] = useState<string[]>([]);

  const onFiles = useCallback((files: FileList | null) => {
    if (!files) return;
    Array.from(files)
      .slice(0, 5 - images.length)
      .forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string") {
            setImages((prev) => [...prev, reader.result as string].slice(0, 5));
          }
        };
        reader.readAsDataURL(file);
      });
  }, [images.length]);

  async function handleSubmit() {
    setLoading(true);
    try {
      await createVehicle({
        make,
        model,
        year: Number(year),
        price: Number(price),
        images,
      });
      toast({ title: "Vehicle added", description: `${year} ${make} ${model} is now in inventory.` });
      setOpen(false);
      setMake("");
      setModel("");
      setPrice("");
      setImages([]);
      onCreated();
    } catch (e) {
      toast({
        variant: "destructive",
        title: "Could not add vehicle",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4" />
          Add vehicle
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add vehicle to inventory</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label>Make</Label>
              <Input value={make} onChange={(e) => setMake(e.target.value)} placeholder="Hyundai" />
            </div>
            <div className="grid gap-2">
              <Label>Model</Label>
              <Input value={model} onChange={(e) => setModel(e.target.value)} placeholder="Creta" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label>Year</Label>
              <Input value={year} onChange={(e) => setYear(e.target.value)} type="number" />
            </div>
            <div className="grid gap-2">
              <Label>Price (INR)</Label>
              <Input value={price} onChange={(e) => setPrice(e.target.value)} type="number" placeholder="1199000" />
            </div>
          </div>
          <div className="grid gap-2">
            <Label>Photos</Label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-6 py-8 transition hover:border-accent hover:bg-slate-100">
              <ImagePlus className="mb-2 h-8 w-8 text-slate-400" />
              <span className="text-sm text-muted-foreground">Drop images or click to upload (max 5)</span>
              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
            </label>
            {images.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {images.map((src, i) => (
                  <img key={i} src={src} alt="" className="h-24 w-full rounded-lg object-cover" />
                ))}
              </div>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleSubmit} disabled={loading || !make || !model || !price}>
            {loading ? "Saving..." : "Save vehicle"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
