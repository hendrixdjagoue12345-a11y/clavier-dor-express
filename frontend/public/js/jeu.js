// Interaction de la page de jeu : réponses, jokers et résultat.
// Le serveur reste la référence : après chaque étape, on recharge la page
// pour afficher l'état réel de la partie (prochaine question, jokers restants).

(() => {
    // Largeur de la barre de progression (valeur calculée par le serveur)
    document.querySelectorAll('.progress-bar-fill').forEach((barre) => {
        barre.style.width = `${barre.dataset.largeur}%`;
    });

    const carte = document.getElementById('question');

    // Pas de question affichée : rien à animer (menu de la partie, catégorie terminée...)
    if (!carte) {
        return;
    }

    const idPartie = carte.dataset.partie;
    const idQuestion = Number(carte.dataset.question);
    const estBoss = carte.dataset.boss === 'true';
    const secondeChanceDisponible = carte.dataset.secondeChance === 'true';

    const racine = `/jeu/${idPartie}/categorie/${carte.dataset.categorie}`;
    const options = [...carte.querySelectorAll('.answer-option')];
    const boutonsJokers = [...document.querySelectorAll('.joker-button')];
    const zoneResultat = document.getElementById('feedback');

    let occupe = false;

    // Envoyer une action au serveur et renvoyer sa réponse JSON
    const envoyer = async (chemin, corps) => {
        const reponse = await fetch(racine + chemin, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
            },
            body: JSON.stringify(corps),
        });

        let donnees = null;

        try {
            donnees = await reponse.json();
        } catch (erreur) {
            // Réponse non JSON (session expirée, redirection...)
        }

        if (!reponse.ok || !donnees) {
            throw new Error(
                (donnees && donnees.message) ||
                'Une erreur est survenue. Recharge la page et réessaie.'
            );
        }

        return donnees;
    };

    // Activer ou désactiver tous les boutons pendant un échange avec le serveur
    const bloquer = (bloque) => {
        occupe = bloque;
        options.forEach((option) => { option.disabled = bloque; });
        boutonsJokers.forEach((bouton) => {
            if (bloque) {
                bouton.dataset.etatAvant = bouton.disabled ? 'desactive' : 'actif';
                bouton.disabled = true;
            } else if (bouton.dataset.etatAvant === 'actif') {
                bouton.disabled = false;
            }
        });
    };

    // Recharger la page pour afficher l'état réel de la partie
    const recharger = () => window.location.assign(window.location.pathname);

    // Créer un bouton d'action dans la zone de résultat
    const creerBouton = (texte, classe, action) => {
        const bouton = document.createElement('button');
        bouton.type = 'button';
        bouton.className = `btn ${classe}`;
        bouton.textContent = texte;
        bouton.addEventListener('click', action);
        return bouton;
    };

    // Afficher le résultat d'une réponse avec ses boutons d'action
    const afficherResultat = (type, message, boutons) => {
        zoneResultat.className = `question-feedback question-feedback-${type}`;
        zoneResultat.replaceChildren();

        const texte = document.createElement('p');
        texte.textContent = message;
        zoneResultat.append(texte);

        const actions = document.createElement('div');
        actions.className = 'question-feedback-actions';
        actions.append(...boutons);
        zoneResultat.append(actions);

        zoneResultat.hidden = false;

        // Les réponses restent bloquées, mais les boutons du résultat doivent fonctionner
        occupe = false;
        boutonsJokers.forEach((bouton) => { bouton.disabled = true; });

        if (boutons.length) {
            boutons[0].focus();
        }
    };

    // Afficher une erreur et rendre la main au joueur
    const afficherErreur = (erreur) => {
        afficherResultat('erreur', erreur.message, [
            creerBouton('Recharger la page', 'btn-secondary', recharger),
        ]);
    };

    // Utiliser la Seconde chance : la même question réapparaît
    const utiliserSecondeChance = async () => {
        if (occupe) return;
        bloquer(true);

        try {
            await envoyer('/joker/seconde-chance', { idQuestion });
            recharger();
        } catch (erreur) {
            afficherErreur(erreur);
        }
    };

    // Répondre à la question
    const repondre = async (option) => {
        if (occupe) return;
        bloquer(true);

        try {
            const resultat = await envoyer(estBoss ? '/boss' : '/reponse', {
                idQuestion,
                reponse: option.dataset.lettre,
            });

            option.classList.add(resultat.correcte ? 'is-correct' : 'is-wrong');

            if (estBoss) {
                if (resultat.partieTerminee) {
                    afficherResultat('succes', resultat.message, [
                        creerBouton('Voir ma victoire', 'btn-primary', () => {
                            window.location.assign(`/jeu/${idPartie}/resultat`);
                        }),
                    ]);
                } else if (resultat.correcte) {
                    afficherResultat('succes', resultat.message, [
                        creerBouton('Retour au menu', 'btn-primary', () => {
                            window.location.assign('/menu');
                        }),
                    ]);
                } else {
                    afficherResultat('erreur', resultat.message, [
                        creerBouton('Retenter le boss', 'btn-primary', recharger),
                    ]);
                }
                return;
            }

            if (resultat.correcte) {
                afficherResultat('succes', 'Bonne réponse !', [
                    creerBouton('Question suivante', 'btn-primary', recharger),
                ]);
                return;
            }

            // Mauvaise réponse : la Seconde chance est proposée si elle reste disponible
            const boutons = [creerBouton('Question suivante', 'btn-secondary', recharger)];

            if (secondeChanceDisponible) {
                boutons.unshift(
                    creerBouton('Utiliser ma Seconde chance', 'btn-primary', utiliserSecondeChance)
                );
            }

            afficherResultat('erreur', 'Mauvaise réponse.', boutons);
        } catch (erreur) {
            afficherErreur(erreur);
        }
    };

    // Jokers 50/50 et Passer
    const utiliserJoker = async (bouton) => {
        if (occupe) return;
        bloquer(true);

        try {
            const resultat = await envoyer(`/joker/${bouton.dataset.joker}`, { idQuestion });

            if (bouton.dataset.joker === 'passer') {
                recharger();
                return;
            }

            // 50/50 : on ne garde que les deux réponses restantes
            options.forEach((option) => {
                option.hidden = !resultat.reponsesDisponibles.includes(option.dataset.lettre);
            });

            const element = bouton.closest('.joker-item');
            element.classList.add('joker-item-epuise');
            element.querySelector('.joker-stock').textContent = 'Déjà utilisé';

            // Après un 50/50, Passer n'est plus possible sur cette question
            boutonsJokers.forEach((autre) => { autre.dataset.etatAvant = 'desactive'; });
            bloquer(false);
        } catch (erreur) {
            afficherErreur(erreur);
        }
    };

    options.forEach((option) => {
        option.addEventListener('click', () => repondre(option));
    });

    boutonsJokers.forEach((bouton) => {
        bouton.addEventListener('click', () => utiliserJoker(bouton));
    });

    // Raccourcis clavier : A, B, C ou D pour répondre
    document.addEventListener('keydown', (evenement) => {
        if (occupe || !zoneResultat.hidden || evenement.ctrlKey || evenement.metaKey || evenement.altKey) {
            return;
        }

        const option = options.find(
            (element) => element.dataset.lettre === evenement.key.toLowerCase() && !element.hidden
        );

        if (option) {
            repondre(option);
        }
    });
})();
