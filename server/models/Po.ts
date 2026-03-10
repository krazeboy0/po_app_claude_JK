import mongoose from 'mongoose'

const vendorSchema = new mongoose.Schema(
  {
    name:    { type: String, required: true },
    address: { type: String, required: true },
    pan:     { type: String, default: '' },
    gst:     { type: String, default: '' },
  },
  { _id: false },
)

const poItemSchema = new mongoose.Schema(
  {
    name:         { type: String, required: true },
    quantity:     { type: Number, required: true },
    price:        { type: Number, required: true },
    imageDataUrl: { type: String, default: '' },
  },
  { _id: false },
)

const poSchema = new mongoose.Schema({
  id:          { type: Number, required: true, unique: true },
  number:      { type: String, required: true },
  dateDisplay: { type: String, required: true },
  vendor:      { type: vendorSchema, required: true },
  total:       { type: Number, required: true },
  items:       { type: [poItemSchema], default: [] },
})

export const Po = mongoose.model('Po', poSchema)
