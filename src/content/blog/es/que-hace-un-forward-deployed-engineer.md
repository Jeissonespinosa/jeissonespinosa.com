---
id: forward-deployed-engineer
title: ¿Qué hace realmente un Forward Deployed Engineer?
description: Una explicación sencilla del rol de Forward Deployed Engineer, en qué se diferencia de un ingeniero de software o de soluciones, y cómo es el trabajo en el día a día.
date: 2026-12-20
tags: forward deployed engineer, FDE, agentes de IA, carrera profesional
---

Un Forward Deployed Engineer (FDE) es un ingeniero que trabaja dentro del problema del cliente en lugar de dentro del equipo de producto. El trabajo consiste en tomar una tecnología capaz pero genérica, sentarse con las personas que la necesitan y entregar algo que funcione en su entorno real, con sus datos, sus herramientas y sus restricciones.

El título viene de Palantir, que construyó su negocio enviando ingenieros a trabajar al lado de los clientes. Las empresas de IA lo adoptaron porque los modelos de lenguaje tienen la misma brecha: el modelo impresiona en una demo y queda a medias en una empresa real. Alguien tiene que cerrar esa brecha, y por eso [la demanda del rol ha crecido rápido](https://thenewstack.io/why-the-forward-deployed-engineer-is-techs-hottest-job/).

## Qué hace un FDE en el día a día

El trabajo sigue la vida de una implementación, no un tablero de sprints:

1. **Descubrimiento.** Hablar con las personas que hacen el trabajo hoy. Averiguar qué hacen en realidad, que rara vez es lo que dice el documento del proceso.
2. **Definición del alcance.** Convertir una meta vaga ("usar IA en soporte") en un problema concreto y medible ("calificar cada conversación de soporte y mostrarle al equipo dónde pierde clientes").
3. **Construcción.** Escribir la integración, el agente, los prompts, el pipeline de datos. Normalmente solo o en un equipo muy pequeño, y normalmente sobre sistemas que no elegiste.
4. **Puesta en producción.** Dejarlo funcionando en producción, con usuarios reales, permisos reales y casos límite reales.
5. **Responsabilidad.** Vigilar las métricas después del lanzamiento, arreglar lo que se rompe y llevar lo aprendido de vuelta al equipo de producto.

El último paso es lo que separa este rol de la consultoría. Un FDE no entrega una presentación. Responde por que la solución se use.

## FDE vs. ingeniero de software vs. ingeniero de soluciones

| | Ingeniero de software | Ingeniero de soluciones | Forward Deployed Engineer |
|---|---|---|---|
| Trabaja sobre todo con | El equipo de producto | Ventas y prospectos | Los operadores de un cliente |
| Construye | El producto principal | Demos y pruebas de concepto | Código de producción para un cliente específico |
| Se mide por | Funcionalidades entregadas | Negocios apoyados | El resultado del cliente después del lanzamiento |
| Ambigüedad típica | Baja a media | Media | Alta |

Un ingeniero de soluciones ayuda al cliente a decidirse a comprar. Un Forward Deployed Engineer se asegura de que la compra se convierta en un sistema que funciona.

## Las habilidades que importan

La mayoría de las ofertas de trabajo listan un stack. El stack importa menos que estas cuatro cosas:

- **Preguntar por qué antes que cómo.** La primera solicitud casi nunca es el problema real.
- **Construir de punta a punta.** Tienes que poder pasar de un esquema de base de datos a una API y a una interfaz sin esperar a otro equipo.
- **Trabajo de integración.** APIs REST, webhooks, autenticación, exportaciones desordenadas. La mayor parte del trabajo es conectar sistemas que nunca fueron diseñados para hablarse entre sí.
- **Comunicación clara.** En la mañana le explicas ventajas y desventajas a un gerente de operaciones y en la tarde depuras un webhook.

Para los roles de FDE enfocados en IA, súmale el diseño de prompts y herramientas, la evaluación de las respuestas del agente contra casos reales, y saber cuándo una automatización simple es mejor que un agente.

## Cómo se ve el trabajo en la práctica

Mis propios proyectos siguen esta forma. En una plataforma de galerías para fotógrafos, la solicitud era "ayudar a soporte con IA". Después de observar cómo trabajaba el equipo, la versión útil fue un agente que lee cada conversación de soporte, la evalúa y alimenta un dashboard que el equipo usa para dar retroalimentación. En un organismo de certificación, la solicitud era un sitio web nuevo; la ganancia más grande fue un CRM a medida que hace seguimiento a cada expediente de certificación y automatiza el onboarding, los recordatorios y la revisión de documentos.

En ambos casos la parte valiosa no fue el modelo. Fue encontrar el problema concreto, conectarse a los sistemas que ya estaban en uso y quedarse hasta que funcionara.

## Preguntas frecuentes

### ¿Un Forward Deployed Engineer es un rol de ventas?

No. Los FDE suelen participar en llamadas con clientes, pero escriben y entregan código de producción. Se miden por si la implementación funciona, no por cerrar negocios.

### ¿Se necesita un título en ingeniería de sistemas para ser FDE?

Muchas ofertas lo piden, y muchas empresas contratan más bien con base en evidencia de trabajo entregado. Lo que tienes que demostrar es que puedes tomar un problema de negocio ambiguo y entregar por tu cuenta software que funcione para resolverlo.

### ¿Qué es un Forward Deployed AI Engineer?

Es el mismo rol enfocado en productos con LLM: desplegar agentes, construir integraciones de recuperación de información y de herramientas, y evaluar el comportamiento del modelo dentro de los flujos de trabajo de un cliente específico.
