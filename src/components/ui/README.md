# components/ui

Piezas de interfaz reutilizables y sin lógica de dominio.

- `inspector-fields.tsx`: `Section`, `ResetButton`, `NumberField`, `RangeField`, `TextField`, `TextAreaField`, `CheckboxField`, `PercentField`, `Toggle`, `SelectField`, `InlineSelectField` y `ColorField`.
- `hooks/useInspectorFields.ts`: borradores y commits de los campos numéricos y de color.

Si un control se usa en más de un inspector, debe vivir aquí. Los paneles del editor solo componen estos campos y aportan su lógica de dominio.
