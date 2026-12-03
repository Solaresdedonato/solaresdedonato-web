import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CodigoPaisSelect } from '@/components/CodigoPaisSelect'
import { ISO_PAIS_DEFAULT, telefonoConCodigo, type IsoPais } from '@/shared/utils/telefono'
import { abrirWhatsApp, mensajeDesdeWeb } from '@/shared/utils/whatsapp'
import { contactoFormSchema, PROYECTOS_INTERES, type ContactoFormValues } from '../schemas/contacto.schema'
import { useEnviarContacto } from '../hooks/useEnviarContacto'

export function ContactoForm() {
  const { enviar, isLoading } = useEnviarContacto()
  const [codigoPais, setCodigoPais] = useState<IsoPais>(ISO_PAIS_DEFAULT)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactoFormValues>({
    resolver: zodResolver(contactoFormSchema),
    defaultValues: { nombre: '', apellido: '', email: '', telefono: '', proyectoInteres: '', mensaje: '' },
  })

  const [enviado, setEnviado] = useState(false)

  const onSubmit = (values: ContactoFormValues) => {
    const telefono = telefonoConCodigo(codigoPais, values.telefono)
    // Primero WhatsApp (tiene que abrirse enseguida del clic para que el navegador no lo bloquee)…
    abrirWhatsApp(
      mensajeDesdeWeb([
        values.proyectoInteres && `Me interesa: ${values.proyectoInteres}.`,
        values.mensaje.trim(),
        `Nombre: ${values.nombre.trim()} ${values.apellido.trim()}`,
        `Email: ${values.email.trim()}`,
        `Teléfono: ${telefono}`,
      ]),
    )
    setEnviado(true)
    // …y además queda guardada en el backoffice (Consultas), como respaldo.
    enviar({ ...values, telefono }, { onSuccess: () => reset() })
  }

  return (
    <form className="form-contacto" onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="input-grupo">
        <div className="campo">
          <label htmlFor="contacto-nombre">Nombre</label>
          <input id="contacto-nombre" placeholder="Tu nombre" {...register('nombre')} />
          {errors.nombre && <span style={{ color: '#d97b7b', fontSize: '0.72rem' }}>{errors.nombre.message}</span>}
        </div>
        <div className="campo">
          <label htmlFor="contacto-apellido">Apellido</label>
          <input id="contacto-apellido" placeholder="Tu apellido" {...register('apellido')} />
          {errors.apellido && <span style={{ color: '#d97b7b', fontSize: '0.72rem' }}>{errors.apellido.message}</span>}
        </div>
      </div>

      <div className="input-grupo">
        <div className="campo">
          <label htmlFor="contacto-email">Email</label>
          <input id="contacto-email" type="email" placeholder="tu@email.com" {...register('email')} />
          {errors.email && <span style={{ color: '#d97b7b', fontSize: '0.72rem' }}>{errors.email.message}</span>}
        </div>
        <div className="campo">
          <label htmlFor="contacto-telefono">Teléfono / WhatsApp</label>
          <div className="campo-telefono">
            <CodigoPaisSelect value={codigoPais} onChange={setCodigoPais} />
            <input id="contacto-telefono" type="tel" {...register('telefono')} />
          </div>
          {errors.telefono && <span style={{ color: '#d97b7b', fontSize: '0.72rem' }}>{errors.telefono.message}</span>}
        </div>
      </div>

      <div className="campo">
        <label htmlFor="contacto-proyecto">Proyecto de interés</label>
        <select id="contacto-proyecto" {...register('proyectoInteres')}>
          <option value="">Seleccioná un proyecto</option>
          {PROYECTOS_INTERES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <div className="campo">
        <label htmlFor="contacto-mensaje">Mensaje</label>
        <textarea id="contacto-mensaje" placeholder="Contanos en qué podemos ayudarte..." {...register('mensaje')} />
        {errors.mensaje && <span style={{ color: '#d97b7b', fontSize: '0.72rem' }}>{errors.mensaje.message}</span>}
      </div>

      {enviado && (
        <p style={{ color: '#8fd19e', fontSize: '0.85rem' }}>
          ¡Gracias! Te abrimos WhatsApp con tu consulta: solo tenés que tocar enviar.
        </p>
      )}

      <button type="submit" className="btn-form" disabled={isLoading}>
        {isLoading ? 'Enviando…' : 'Enviar consulta por WhatsApp'}
      </button>
    </form>
  )
}
