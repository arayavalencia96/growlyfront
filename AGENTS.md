# Growly Front

Web de Growly: React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router, React Hook Form y Zod. Consulta `README.md` y `docs/` antes de cambiar rutas o flujos. Si existe el directorio padre compartido, aplica también `../AGENTS.md`.

## Convenciones

- Sigue la organización de `src/app`, `src/modules` y `src/common`. Coloca reglas de presentación en componentes y hooks; concentra llamadas HTTP y manejo de sesión en servicios existentes.
- Usa nombres nuevos en inglés para variables, componentes, hooks y archivos. Respeta las convenciones del módulo y el contrato real del backend; ajusta tipos, validaciones y estados de error cuando cambie una respuesta de API.
- Reutiliza componentes y patrones existentes cuando tengan el mismo comportamiento. Aplica SOLID y DRY sin crear capas o componentes compartidos por una sola coincidencia superficial.
- Mantén formularios accesibles: etiquetas, estados de error comprensibles, foco y uso por teclado. Considera carga, vacío y error, además del caso exitoso. No expongas saldos privados cuando el usuario active su ocultamiento.
- No guardes secretos en el bundle, en `VITE_*`, ni registres tokens o datos financieros sensibles en consola. Respeta los mecanismos existentes de sesión y autorización.

## Verificación y documentación

- Tras implementar, ejecuta las verificaciones existentes pertinentes: `npm run lint`, `npm run test:unit`, `npm run build`. Revisa manualmente la pantalla afectada cuando sea posible.
- Puedes ejecutar pruebas existentes. Pide aprobación al usuario antes de escribir o ampliar pruebas unitarias nuevas; primero implementa y verifica la lógica disponible.
- Actualiza `README.md` o `docs/` si cambian rutas, configuración, flujos de usuario o comportamiento documentado.
- Si trabajas fuera del directorio padre compartido, genera o consulta un grafo local de este repositorio; no asumas que `../graphify-out/graph.json` existe en otro clon.
