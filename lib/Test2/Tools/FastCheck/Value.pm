package Test2::Tools::FastCheck::Value;

use v5.36;

# Ported from src/check/arbitrary/definition/Value.ts and src/check/symbols.ts

use Exporter 'import';
use Hash::Util::FieldHash qw(fieldhash);
use Scalar::Util qw(blessed isweak refaddr weaken);
use Test2::Tools::FastCheck::Stringify ();

our @EXPORT_OK =
    qw(has_clone_method clone_if_needed clone_value set_clone_method copy_containers keep_identity);

# A stateful value can tell how to get a fresh copy of itself:
# - objects implement a method called FC_CLONE,
# - for references that cannot have methods, the cloner gets recorded here.
fieldhash my %cloner_of;

sub set_clone_method ($ref, $cloner) {
    $cloner_of{$ref} = $cloner;
    return $ref;
}

sub has_clone_method ($v) {
    return !!0 unless ref $v;
    return !!1 if %cloner_of && exists $cloner_of{$v};
    return !!(blessed($v) && $v->can('FC_CLONE'));
}

sub clone_value ($v) {
    return $cloner_of{$v}->() if exists $cloner_of{$v};
    return $v->FC_CLONE;
}

sub clone_if_needed ($v) { ref $v && has_clone_method($v) ? clone_value($v) : $v }

# Not in fast-check. A user's function receives copies of the arrays and hashes: modifying them must
# not modify the values the shrinker starts from, else it may never end.

# The ones given by the user, to fc->constant, keep their identity, as what they contain: it has to
# stay shared whatever the path leading to it
fieldhash my %kept;

sub keep_identity ($ref) {
    my $type = ref $ref;
    return if $type ne 'ARRAY' && $type ne 'HASH' or exists $kept{$ref};
    return if $type eq 'ARRAY' ? tied @$ref : tied %$ref;

    $kept{$ref} = !!1;
    keep_identity($_) for $type eq 'ARRAY' ? @$ref : @$ref{ sort keys %$ref };
    return;
}

# Objects and tied containers are not copied. $copies keeps what is shared, or cyclic, the same way
# in the copy. $weak collects the weak references.
sub _copy ($value, $copies, $weak) {
    my $type = ref $value;

    return $value if $type ne 'ARRAY' && $type ne 'HASH';
    return $value if %kept && exists $kept{$value};
    return $value if $type eq 'ARRAY' ? tied @$value : tied %$value;
    return $copies->{ refaddr $value } if exists $copies->{ refaddr $value };

    my $copy = $copies->{ refaddr $value } = $type eq 'ARRAY' ? [] : {};

    if ($type eq 'ARRAY') {
        $#$copy = $#$value;

        # Keeping the holes of sparse arrays
        for my $index (grep { exists $value->[$_] } 0 .. $#$value) {
            if (isweak($value->[$index])) {
                push @$weak, [ $value->[$index], \$copy->[$index] ];
            } else {
                $copy->[$index] = _copy($value->[$index], $copies, $weak);
            }
        }
    } else {
        for my $key (sort keys %$value) {
            if (isweak($value->{$key})) {
                push @$weak, [ $value->{$key}, \$copy->{$key} ];
            } else {
                $copy->{$key} = _copy($value->{$key}, $copies, $weak);
            }
        }
    }

    if (%cloner_of && exists $cloner_of{$value}) {
        # The original rebuilds the value from the items it has been made of
        my $cloner = $cloner_of{$value};
        $cloner_of{$copy} = sub { copy_containers(scalar $cloner->()) };
    }
    Test2::Tools::FastCheck::Stringify::keep_to_string_method($value, $copy);
    return $copy;
}

sub copy_containers ($value) {
    my (%copies, @weak);
    my $copy = _copy($value, \%copies, \@weak);

    # Once everything is copied: the target of a weak reference gets replaced by its copy, if it has
    # one. Else nothing would hold a copy.
    for (@weak) {
        my ($target, $into) = @$_;
        $$into = $copies{ refaddr $target } // $target;
        weaken($$into);
    }

    return $copy;
}

sub new ($class, $value, $context = undef, $custom_get_value = undef) {
    return bless {
        value_           => $value,
        context          => $context,
        has_to_be_cloned => defined $custom_get_value
            || (ref $value && has_clone_method($value)),
        read_once        => !!0,
        custom_get_value => $custom_get_value,
    }, $class;
}

sub context ($self) { $self->{context} }

sub has_to_be_cloned ($self) { $self->{has_to_be_cloned} }

# The raw value, never cloned
sub value_ ($self) { $self->{value_} }

# The value itself for the first read, a clone of it for the next ones
sub value ($self) {
    return $self->{value_} unless $self->{has_to_be_cloned};
    return $self->{custom_get_value}->() if $self->{custom_get_value};

    if (!$self->{read_once}) {
        $self->{read_once} = !!1;
        return $self->{value_};
    }

    return clone_value($self->{value_});
}

1;
