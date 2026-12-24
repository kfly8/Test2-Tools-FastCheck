package B;

use v5.36;

# zeroperl has no B. Test2 only needs the name of a sub, and to know whether a glob has a scalar.

use Exporter 'import';
use Sub::Util ();

our @EXPORT_OK = qw(svref_2object);

sub svref_2object ($ref) {
    return bless { ref => $ref }, ref $ref eq 'GLOB' ? 'B::GV' : 'B::CV';
}

package B::CV {
    sub _full_name ($self) { Sub::Util::subname($self->{ref}) // 'main::__ANON__' }

    sub GV ($self) { $self }

    sub START ($self) { undef }

    sub FILE ($self) { $0 }

    sub NAME ($self) { $self->_full_name =~ s/.*:://sr }

    sub STASH ($self) { bless { name => $self->_full_name =~ s/::[^:]*\z//r }, 'B::HV' }
}

package B::HV {
    sub NAME ($self) { $self->{name} }
}

package B::GV {
    sub SV ($self) { bless {}, 'B::SV' }
}

1;
