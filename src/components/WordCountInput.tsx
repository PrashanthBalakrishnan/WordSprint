import { useState } from "react"
import Modal from "./Modal"

export default function WordCountInput() {
  const [isModalOpen, setIsModalOpen] = useState(false)

  return (
    <div>
      <button
        onClick={() => setIsModalOpen(true)}
        style={{
          background: "linear-gradient(135deg, #d4aa65 0%, #e8c87a 50%, #c9a35a 100%)",
          border: "none",
          borderRadius: "8px",
          color: "#0d1b2a",
          cursor: "pointer",
          fontFamily: "inherit",
          fontSize: "1rem",
          fontWeight: 600,
          padding: "0.65rem 1.4rem",
        }}
      >
        Open Modal
      </button>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="WordSprint"
      >
        <p>This is a reusable modal component. Press <strong>Escape</strong> or click outside to close it.</p>
      </Modal>
    </div>
  )
}
