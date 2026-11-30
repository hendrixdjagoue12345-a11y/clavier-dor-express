
/**
 * Gère les interactions des formulaires d'authentification.
 */

document.addEventListener('DOMContentLoaded', () => {

    // Vérification de la confirmation du mot de passe.
    const motDePasse = document.getElementById('mot_de_passe');
    const confirmation = document.getElementById(
        'confirmation_mot_de_passe'
    );

    const messageCorrespondance = document.getElementById(
        'password-match-message'
    );

    if (motDePasse && confirmation) {
        const verifierCorrespondance = () => {
            if (!confirmation.value) {
                confirmation.setCustomValidity('');

                if (messageCorrespondance) {
                    messageCorrespondance.textContent = '';
                }

                return;
            }

            const correspond = motDePasse.value === confirmation.value;

            confirmation.setCustomValidity(
                correspond
                    ? ''
                    : 'Les mots de passe ne correspondent pas.'
            );

            if (messageCorrespondance) {
                messageCorrespondance.textContent = correspond
                    ? 'Les mots de passe correspondent.'
                    : 'Les mots de passe ne correspondent pas.';
            }
        };

        motDePasse.addEventListener('input', verifierCorrespondance);
        confirmation.addEventListener('input', verifierCorrespondance);
    }

    // Empêcher les doubles soumissions des formulaires.
    const formulaires = document.querySelectorAll('.auth-card form');

    formulaires.forEach((formulaire) => {
        formulaire.addEventListener('submit', (event) => {
            if (formulaire.dataset.submitting === 'true') {
                event.preventDefault();
                return;
            }

            formulaire.dataset.submitting = 'true';
            formulaire.setAttribute('aria-busy', 'true');

            const bouton = formulaire.querySelector(
                'button[type="submit"]'
            );

            if (bouton) {
                bouton.disabled = true;

                bouton.textContent =
                    formulaire.id === 'inscription-form'
                        ? 'Création du compte...'
                        : 'Connexion en cours...';
            }
        });
    });
});
