import './Parcel.css';

// The image keeps the original dock footprint. The rim and hinges are decorative.
export default function Parcel({ open }) {
  return (
    <span className="pl-parcel" data-open={open} aria-hidden="true">
      <span className="pl-parcel-lift">
        <img src="/assets/pulso/box.webp" alt="" />
        <span className="pl-parcel-rim">
          <span className="pl-parcel-flap" />
          <span className="pl-parcel-flap" />
        </span>
      </span>
    </span>
  );
}
